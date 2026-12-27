-- Product photos: public read, owner/manager-only uploads and updates.
alter table public.products add column if not exists image_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Managers upload product images" on storage.objects;
create policy "Managers upload product images" on storage.objects
for insert to authenticated
with check (bucket_id='product-images' and app_private.has_any_role(array['owner'::public.app_role,'manager'::public.app_role]));

drop policy if exists "Managers update product images" on storage.objects;
create policy "Managers update product images" on storage.objects
for update to authenticated
using (bucket_id='product-images' and app_private.has_any_role(array['owner'::public.app_role,'manager'::public.app_role]))
with check (bucket_id='product-images' and app_private.has_any_role(array['owner'::public.app_role,'manager'::public.app_role]));

drop policy if exists "Managers delete product images" on storage.objects;
create policy "Managers delete product images" on storage.objects
for delete to authenticated
using (bucket_id='product-images' and app_private.has_any_role(array['owner'::public.app_role,'manager'::public.app_role]));

create or replace function public.set_product_image(p_product_id uuid, p_image_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app_private.has_any_role(array['owner'::public.app_role,'manager'::public.app_role]) then
    raise exception 'Only owner or manager can update product images';
  end if;
  if p_image_url is not null and length(p_image_url)>2048 then
    raise exception 'Image URL is too long';
  end if;
  update public.products set image_url=p_image_url, updated_at=now() where id=p_product_id;
  if not found then raise exception 'Product not found'; end if;
end;
$$;
revoke all on function public.set_product_image(uuid,text) from public, anon;
grant execute on function public.set_product_image(uuid,text) to authenticated;
