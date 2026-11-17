
create type public.app_role as enum ('admin', 'operador');
create type public.point_role as enum ('entrada', 'intermediario', 'saida', 'receptor');
create type public.collection_frequency as enum ('diaria','semanal','quinzenal','mensal','bimestral','trimestral','semestral');
create type public.analysis_type as enum ('interna','externa');
create type public.weather_condition as enum ('sol','nublado','chuva');
create type public.result_status as enum ('conforme','alerta','nao_conforme','sem_limite');

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- Roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Profiles visíveis para usuários logados" on public.profiles for select to authenticated using (true);
create policy "Usuário edita o próprio perfil" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Admin edita perfis" on public.profiles for update to authenticated using (public.has_role(auth.uid(),'admin'));

create policy "Ver próprios papéis ou admin vê todos" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "Admin insere papéis" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "Admin altera papéis" on public.user_roles for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Admin remove papéis" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)), new.email);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'operador');
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Sampling points
create table public.sampling_points (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  role public.point_role not null default 'intermediario',
  evaluate_compliance boolean not null default false,
  aliases text[] not null default '{}',
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.sampling_points to authenticated;
grant all on public.sampling_points to service_role;
alter table public.sampling_points enable row level security;
create policy "Pontos visíveis" on public.sampling_points for select to authenticated using (true);
create policy "Admin cria pontos" on public.sampling_points for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "Admin altera pontos" on public.sampling_points for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Admin remove pontos" on public.sampling_points for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- Parameters
create table public.parameters (
  id uuid primary key default gen_random_uuid(),
  acronym text not null unique,
  name text not null,
  unit text not null default '',
  min_value numeric,
  max_value numeric,
  target_value numeric,
  alert_pct numeric not null default 85,
  analysis_type public.analysis_type not null default 'interna',
  removal_min_pct numeric,
  decimals int not null default 2,
  aliases text[] not null default '{}',
  legislation text,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.parameters to authenticated;
grant all on public.parameters to service_role;
alter table public.parameters enable row level security;
create policy "Parâmetros visíveis" on public.parameters for select to authenticated using (true);
create policy "Admin cria parâmetros" on public.parameters for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "Admin altera parâmetros" on public.parameters for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Admin remove parâmetros" on public.parameters for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- Sampling plan
create table public.point_parameters (
  id uuid primary key default gen_random_uuid(),
  point_id uuid not null references public.sampling_points(id) on delete cascade,
  parameter_id uuid not null references public.parameters(id) on delete cascade,
  frequency public.collection_frequency not null default 'mensal',
  min_value numeric,
  max_value numeric,
  created_at timestamptz not null default now(),
  unique (point_id, parameter_id)
);
grant select, insert, update, delete on public.point_parameters to authenticated;
grant all on public.point_parameters to service_role;
alter table public.point_parameters enable row level security;
create policy "Plano visível" on public.point_parameters for select to authenticated using (true);
create policy "Admin cria plano" on public.point_parameters for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "Admin altera plano" on public.point_parameters for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Admin remove plano" on public.point_parameters for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- Collections
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  point_id uuid not null references public.sampling_points(id) on delete restrict,
  collected_at timestamptz not null default now(),
  responsible text not null default '',
  weather public.weather_condition,
  laboratory text,
  report_number text,
  report_file_path text,
  notes text,
  source text not null default 'app',
  created_by uuid,
  created_at timestamptz not null default now()
);
create index collections_point_date_idx on public.collections(point_id, collected_at desc);
create index collections_date_idx on public.collections(collected_at desc);
grant select, insert, update, delete on public.collections to authenticated;
grant all on public.collections to service_role;
alter table public.collections enable row level security;
create policy "Coletas visíveis" on public.collections for select to authenticated using (true);
create policy "Usuário registra coletas" on public.collections for insert to authenticated with check (created_by = auth.uid());
create policy "Autor ou admin altera coleta" on public.collections for update to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "Autor ou admin remove coleta" on public.collections for delete to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));

-- Results
create table public.results (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  parameter_id uuid not null references public.parameters(id) on delete restrict,
  value numeric not null,
  qualifier text check (qualifier in ('<','>')),
  status public.result_status not null default 'sem_limite',
  corrective_action text,
  created_at timestamptz not null default now(),
  unique (collection_id, parameter_id)
);
create index results_parameter_idx on public.results(parameter_id);
grant select, insert, update, delete on public.results to authenticated;
grant all on public.results to service_role;
alter table public.results enable row level security;
create policy "Resultados visíveis" on public.results for select to authenticated using (true);
create policy "Autor ou admin insere resultados" on public.results for insert to authenticated with check (
  exists (select 1 from public.collections c where c.id = collection_id and (c.created_by = auth.uid() or public.has_role(auth.uid(),'admin'))));
create policy "Autor ou admin altera resultados" on public.results for update to authenticated using (
  exists (select 1 from public.collections c where c.id = collection_id and (c.created_by = auth.uid() or public.has_role(auth.uid(),'admin'))));
create policy "Autor ou admin remove resultados" on public.results for delete to authenticated using (
  exists (select 1 from public.collections c where c.id = collection_id and (c.created_by = auth.uid() or public.has_role(auth.uid(),'admin'))));

-- Compliance evaluation (mirrors src/lib/compliance.ts)
create or replace function public.evaluate_result_status(_value numeric, _min numeric, _max numeric, _alert_pct numeric)
returns public.result_status language plpgsql immutable set search_path = public as $$
declare
  margin numeric := (100 - coalesce(_alert_pct, 85)) / 100.0;
  band numeric;
begin
  if _min is null and _max is null then return 'sem_limite'; end if;
  if _max is not null and _value > _max then return 'nao_conforme'; end if;
  if _min is not null and _value < _min then return 'nao_conforme'; end if;
  if _min is not null and _max is not null then
    band := (_max - _min) * margin;
    if _value > _max - band or _value < _min + band then return 'alerta'; end if;
  elsif _max is not null then
    if _value >= _max * (1 - margin) then return 'alerta'; end if;
  else
    if _value <= _min * (1 + margin) then return 'alerta'; end if;
  end if;
  return 'conforme';
end;
$$;

create or replace function public.set_result_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_eval boolean; v_min numeric; v_max numeric; v_alert numeric;
begin
  select sp.evaluate_compliance,
         coalesce(pp.min_value, p.min_value),
         coalesce(pp.max_value, p.max_value),
         p.alert_pct
    into v_eval, v_min, v_max, v_alert
  from public.collections c
  join public.sampling_points sp on sp.id = c.point_id
  join public.parameters p on p.id = new.parameter_id
  left join public.point_parameters pp on pp.point_id = c.point_id and pp.parameter_id = new.parameter_id
  where c.id = new.collection_id;
  if coalesce(v_eval, false) = false then
    new.status := 'sem_limite';
  else
    new.status := public.evaluate_result_status(new.value, v_min, v_max, v_alert);
  end if;
  return new;
end;
$$;
create trigger results_set_status before insert or update on public.results for each row execute function public.set_result_status();

-- Recompute statuses when limits change
create or replace function public.recompute_status_parameter() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.results set value = value where parameter_id = new.id;
  return new;
end; $$;
create trigger parameters_recompute after update of min_value, max_value, alert_pct on public.parameters for each row execute function public.recompute_status_parameter();

create or replace function public.recompute_status_point() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.results r set value = r.value from public.collections c where c.id = r.collection_id and c.point_id = new.id;
  return new;
end; $$;
create trigger points_recompute after update of evaluate_compliance on public.sampling_points for each row execute function public.recompute_status_point();

create or replace function public.recompute_status_plan() returns trigger language plpgsql security definer set search_path = public as $$
declare v_point uuid; v_param uuid;
begin
  if tg_op = 'DELETE' then v_point := old.point_id; v_param := old.parameter_id;
  else v_point := new.point_id; v_param := new.parameter_id; end if;
  update public.results r set value = r.value from public.collections c
   where c.id = r.collection_id and c.point_id = v_point and r.parameter_id = v_param;
  return null;
end; $$;
create trigger plan_recompute after insert or delete or update of min_value, max_value on public.point_parameters for each row execute function public.recompute_status_plan();

-- Flat view for dashboards and exports
create view public.v_results with (security_invoker = on) as
select r.id, r.collection_id, r.parameter_id, r.value, r.qualifier, r.status, r.corrective_action,
       c.point_id, c.collected_at, c.responsible, c.weather, c.laboratory, c.report_number, c.source, c.created_by,
       sp.code as point_code, sp.name as point_name, sp.role as point_role,
       p.acronym, p.name as parameter_name, p.unit
from public.results r
join public.collections c on c.id = r.collection_id
join public.sampling_points sp on sp.id = c.point_id
join public.parameters p on p.id = r.parameter_id;
grant select on public.v_results to authenticated;
grant select on public.v_results to service_role;
