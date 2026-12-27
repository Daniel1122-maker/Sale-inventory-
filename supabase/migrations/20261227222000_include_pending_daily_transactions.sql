-- Include pending transactions by creation time and completed sales by completion time.
create or replace function public.get_sales_for_day(p_day date)
returns table(sale_id uuid, receipt_number text, cashier_name text, total numeric, cost_total numeric, status public.sale_status, completed_at timestamptz, payment_method public.payment_method, payment_status public.payment_status)
language plpgsql security definer set search_path=''
as $$
declare v_role public.app_role; v_start timestamptz; v_end timestamptz;
begin
 select role into v_role from public.profiles where id=auth.uid() and is_active=true;
 if v_role is null or v_role not in ('owner','manager','supervisor') then raise exception 'Management access required'; end if;
 v_start := p_day::timestamp at time zone 'Africa/Lagos'; v_end := (p_day + 1)::timestamp at time zone 'Africa/Lagos';
 return query select s.id,s.receipt_number,pr.full_name,s.total,case when v_role in ('owner','manager') then s.cost_total else null::numeric end,
 s.status,coalesce(s.completed_at,s.created_at),p.method,p.status from public.sales s join public.profiles pr on pr.id=s.cashier_id
 left join public.payments p on p.sale_id=s.id where coalesce(s.completed_at,s.created_at)>=v_start and coalesce(s.completed_at,s.created_at)<v_end
 order by coalesce(s.completed_at,s.created_at) desc;
end; $$;
create or replace function public.get_my_sales_for_day(p_day date)
returns table(sale_id uuid, receipt_number text, total numeric, status public.sale_status, completed_at timestamptz, payment_method public.payment_method, payment_status public.payment_status)
language plpgsql security definer set search_path=''
as $$
declare v_start timestamptz; v_end timestamptz;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and is_active=true and role='cashier') then raise exception 'Cashier account required'; end if;
 v_start := p_day::timestamp at time zone 'Africa/Lagos'; v_end := (p_day + 1)::timestamp at time zone 'Africa/Lagos';
 return query select s.id,s.receipt_number,s.total,s.status,coalesce(s.completed_at,s.created_at),p.method,p.status from public.sales s left join public.payments p on p.sale_id=s.id
 where s.cashier_id=auth.uid() and coalesce(s.completed_at,s.created_at)>=v_start and coalesce(s.completed_at,s.created_at)<v_end
 order by coalesce(s.completed_at,s.created_at) desc;
end; $$;