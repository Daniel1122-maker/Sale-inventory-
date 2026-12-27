-- All payment methods are recorded as confirmed at checkout.
-- This intentionally removes supervisor payment verification from the normal sale path.
CREATE OR REPLACE FUNCTION app_private.create_sale_from_cart(
  p_cart_id uuid,
  p_method public.payment_method,
  p_reference text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_amount_tendered numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_cart public.carts%rowtype;
  v_role public.app_role;
  v_sale uuid;
  v_payment uuid;
  v_total numeric(12,2);
  v_cost numeric(12,2);
  v_subtotal numeric(12,2);
  v_receipt text;
begin
  select role into v_role from public.profiles
  where id = auth.uid() and is_active = true;
  if v_role is distinct from 'cashier'::public.app_role then
    raise exception 'Only an active cashier can create a sale';
  end if;

  select * into v_cart from public.carts where id = p_cart_id for update;
  if not found or v_cart.cashier_id <> auth.uid() or v_cart.status <> 'open' then
    raise exception 'Cart is not open for this cashier';
  end if;
  if exists (select 1 from public.cart_removal_requests where cart_id = p_cart_id and status = 'pending') then
    raise exception 'Pending removal request requires supervisor review';
  end if;
  if not exists (select 1 from public.cart_items where cart_id = p_cart_id and is_removed = false) then
    raise exception 'Cart is empty';
  end if;
  if exists (
    select 1 from public.cart_items ci
    left join public.stock_reservations sr on sr.cart_id = ci.cart_id
      and sr.product_id = ci.product_id and sr.status = 'active'
    where ci.cart_id = p_cart_id and ci.is_removed = false
      and (sr.id is null or sr.quantity <> ci.quantity or sr.expires_at < now())
  ) then
    raise exception 'Stock reservation expired; cancel and start a new cart';
  end if;

  select sum(quantity * unit_price), sum(quantity * coalesce(pc.cost_price, 0))
  into v_subtotal, v_cost
  from public.cart_items ci
  left join public.product_costs pc on pc.product_id = ci.product_id
  where ci.cart_id = p_cart_id and ci.is_removed = false;

  v_total := round(v_subtotal, 2);
  v_receipt := 'NS-' || to_char(now() at time zone 'Africa/Lagos', 'YYMMDD') || '-' ||
    lpad(nextval('public.receipt_number_seq')::text, 6, '0');

  insert into public.sales(receipt_number, cashier_id, cart_id, subtotal, discount_total, tax_total, total, cost_total, status)
  values(v_receipt, auth.uid(), p_cart_id, v_subtotal, 0, 0, v_total, v_cost, 'pending_payment')
  returning id into v_sale;

  insert into public.sale_items(sale_id, product_id, sku_snapshot, product_name_snapshot, quantity, unit_price, unit_cost, line_total)
  select v_sale, p.id, p.sku, p.name, ci.quantity, ci.unit_price, coalesce(pc.cost_price, 0), round(ci.quantity * ci.unit_price, 2)
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  left join public.product_costs pc on pc.product_id = p.id
  where ci.cart_id = p_cart_id and ci.is_removed = false;

  insert into public.payments(sale_id, method, status, amount, reference, recorded_by, notes, amount_tendered, change_given, confirmed_by, confirmed_at)
  values(
    v_sale, p_method, 'confirmed'::public.payment_status, v_total, nullif(trim(p_reference), ''),
    auth.uid(), nullif(trim(p_notes), ''),
    case when p_method = 'cash' then coalesce(p_amount_tendered, v_total) else null end,
    case when p_method = 'cash' then greatest(coalesce(p_amount_tendered, v_total) - v_total, 0) else 0 end,
    auth.uid(), now()
  )
  returning id into v_payment;

  update public.carts set status = 'awaiting_payment', updated_at = now() where id = p_cart_id;
  perform app_private.complete_sale(v_sale);
  perform app_private.write_audit('sale.created', 'sale', v_sale::text,
    jsonb_build_object('receipt', v_receipt, 'method', p_method, 'total', v_total, 'payment_status', 'confirmed'));

  return jsonb_build_object(
    'sale_id', v_sale, 'payment_id', v_payment, 'receipt_number', v_receipt,
    'total', v_total,
    'change_due', case when p_method = 'cash' then greatest(coalesce(p_amount_tendered, v_total) - v_total, 0) else 0 end,
    'status', 'completed'
  );
end;
$function$;
