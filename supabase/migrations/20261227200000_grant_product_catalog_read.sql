-- The products table has a SELECT RLS policy, but authenticated clients
-- also need the table-level SELECT privilege for that policy to be evaluated.
grant select on table public.products to authenticated;
