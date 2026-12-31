CREATE OR REPLACE FUNCTION app_private.add_cart_item(p_cart_id uuid, p_product_id uuid, p_quantity numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cart public.carts%rowtype;
  v_product public.products%rowtype;
  v_inv public.inventory%rowtype;
  v_old numeric:=0;
  v_delta numeric;
  v_item uuid;
  v_piece_price numeric;
begin
  if auth.uid() is null or p_quantity is null or p_quantity<=0 then
    raise exception 'Enter a quantity greater than zero';
  end if;

  select * into v_cart from public.carts where id=p_cart_id for update;
  if not found or v_cart.cashier_id<>auth.uid() or v_cart.status<>'open' then
    raise exception 'Checkout is not open for this cashier';
  end if;

  select * into v_product from public.products where id=p_product_id and status='active';
  if not found then raise exception 'Product is unavailable'; end if;

  select * into v_inv from public.inventory where product_id=p_product_id for update;
  if not found then raise exception 'Inventory record is missing'; end if;

  select quantity into v_old from public.cart_items
    where cart_id=p_cart_id and product_id=p_product_id and is_removed=false;
  v_old:=coalesce(v_old,0);
  v_delta:=p_quantity-v_old;
  if v_delta<0 then raise exception 'Item removals require supervisor approval'; end if;
  if v_delta=0 then return jsonb_build_object('ok',true,'quantity',v_old); end if;
  if v_inv.quantity_on_hand-v_inv.quantity_reserved<v_delta then
    raise exception 'Insufficient available stock';
  end if;

  v_piece_price:=coalesce(v_product.piece_price,v_product.selling_price);

  update public.inventory
    set quantity_reserved=quantity_reserved+v_delta,updated_at=now()
    where product_id=p_product_id;

  insert into public.cart_items(cart_id,product_id,quantity,unit_price,added_by,is_removed,removed_at,removed_by)
  values(p_cart_id,p_product_id,p_quantity,v_piece_price,auth.uid(),false,null,null)
  on conflict(cart_id,product_id) do update
    set quantity=excluded.quantity,unit_price=excluded.unit_price,is_removed=false,removed_at=null,removed_by=null
  returning id into v_item;

  insert into public.stock_reservations(cart_id,product_id,quantity,status,expires_at)
  values(p_cart_id,p_product_id,p_quantity,'active',now()+interval '30 minutes')
  on conflict(cart_id,product_id) where status='active'
  do update set quantity=excluded.quantity,expires_at=excluded.expires_at;

  if v_cart.device_id is not null then
    update public.checkout_devices set last_seen_at=now() where id=v_cart.device_id;
  end if;

  perform app_private.write_audit('cart.item_added','cart_item',v_item::text,
    jsonb_build_object('product_id',p_product_id,'quantity',p_quantity,'unit_price',v_piece_price));

  return jsonb_build_object('ok',true,'item_id',v_item,'quantity',p_quantity,'unit_price',v_piece_price);
end;
$function$;