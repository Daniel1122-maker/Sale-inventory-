create or replace function public.set_cart_item_quantity(
  p_cart_id uuid,
  p_cart_item_id uuid,
  p_quantity numeric
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_cart public.carts%rowtype;
  v_item public.cart_items%rowtype;
  v_inventory public.inventory%rowtype;
  v_delta numeric;
begin
  if auth.uid() is null or p_quantity is null or p_quantity < 0 then
    raise exception 'Invalid item quantity';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and is_active = true and role = 'cashier'::public.app_role) then
    raise exception 'Only an active cashier can change checkout quantities';
  end if;
  select * into v_cart from public.carts where id = p_cart_id for update;
  if not found or v_cart.cashier_id <> auth.uid() or v_cart.status <> 'open' then
    raise exception 'Checkout is not open for this cashier';
  end if;
  select * into v_item from public.cart_items
  where id = p_cart_item_id and cart_id = p_cart_id and is_removed = false for update;
  if not found then raise exception 'Item is no longer in this checkout'; end if;
  select * into v_inventory from public.inventory where product_id = v_item.product_id for update;
  if not found then raise exception 'Inventory record is missing'; end if;
  v_delta := p_quantity - v_item.quantity;
  if v_delta > 0 and v_inventory.quantity_on_hand - v_inventory.quantity_reserved < v_delta then
    raise exception 'Insufficient available stock';
  end if;
  update public.inventory set quantity_reserved = greatest(0, quantity_reserved + v_delta), updated_at = now()
  where product_id = v_item.product_id;
  if p_quantity = 0 then
    update public.cart_items set is_removed = true, removed_at = now(), removed_by = auth.uid() where id = p_cart_item_id;
    update public.stock_reservations set status = 'released', expires_at = now()
    where cart_id = p_cart_id and product_id = v_item.product_id and status = 'active';
    perform app_private.write_audit('cart.item_removed', 'cart_item', p_cart_item_id::text,
      jsonb_build_object('cart_id', p_cart_id, 'product_id', v_item.product_id, 'previous_quantity', v_item.quantity));
    return jsonb_build_object('ok', true, 'quantity', 0, 'removed', true);
  end if;
  update public.cart_items set quantity = p_quantity where id = p_cart_item_id;
  update public.stock_reservations set quantity = p_quantity, expires_at = now() + interval '30 minutes'
  where cart_id = p_cart_id and product_id = v_item.product_id and status = 'active';
  perform app_private.write_audit('cart.item_quantity_changed', 'cart_item', p_cart_item_id::text,
    jsonb_build_object('cart_id', p_cart_id, 'product_id', v_item.product_id, 'from', v_item.quantity, 'to', p_quantity));
  return jsonb_build_object('ok', true, 'quantity', p_quantity, 'removed', false);
end;
$function$;
revoke all on function public.set_cart_item_quantity(uuid, uuid, numeric) from public;
grant execute on function public.set_cart_item_quantity(uuid, uuid, numeric) to authenticated;
