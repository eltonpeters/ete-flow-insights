
create or replace function public.plan_last_results()
returns table (point_id uuid, parameter_id uuid, last_at timestamptz)
language sql stable security invoker set search_path = public as $$
  select pp.point_id, pp.parameter_id, max(c.collected_at) as last_at
  from public.point_parameters pp
  left join public.collections c on c.point_id = pp.point_id
  left join public.results r on r.collection_id = c.id and r.parameter_id = pp.parameter_id
  where r.id is not null or c.id is null
  group by pp.point_id, pp.parameter_id
  union
  select pp.point_id, pp.parameter_id, null::timestamptz
  from public.point_parameters pp
  where not exists (select 1 from public.results r join public.collections c on c.id = r.collection_id
                    where c.point_id = pp.point_id and r.parameter_id = pp.parameter_id)
$$;
revoke execute on function public.plan_last_results() from anon;
grant execute on function public.plan_last_results() to authenticated;
