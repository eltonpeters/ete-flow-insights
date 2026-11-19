
create or replace function public.is_team_member(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;
revoke execute on function public.is_team_member(uuid) from anon;
grant execute on function public.is_team_member(uuid) to authenticated;

drop policy "Profiles visíveis para usuários logados" on public.profiles;
create policy "Usuário vê o próprio perfil ou admin vê todos" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(),'admin'));

drop policy "Resultados visíveis" on public.results;
create policy "Equipe vê resultados" on public.results for select to authenticated using (public.is_team_member(auth.uid()));

drop policy "Coletas visíveis" on public.collections;
create policy "Equipe vê coletas" on public.collections for select to authenticated using (public.is_team_member(auth.uid()));

drop policy "Pontos visíveis" on public.sampling_points;
create policy "Equipe vê pontos" on public.sampling_points for select to authenticated using (public.is_team_member(auth.uid()));

drop policy "Parâmetros visíveis" on public.parameters;
create policy "Equipe vê parâmetros" on public.parameters for select to authenticated using (public.is_team_member(auth.uid()));

drop policy "Plano visível" on public.point_parameters;
create policy "Equipe vê plano" on public.point_parameters for select to authenticated using (public.is_team_member(auth.uid()));

drop policy "Usuários logados leem laudos" on storage.objects;
create policy "Equipe lê laudos" on storage.objects for select to authenticated using (bucket_id = 'laudos' and public.is_team_member(auth.uid()));
drop policy "Usuários logados enviam laudos" on storage.objects;
create policy "Equipe envia laudos" on storage.objects for insert to authenticated with check (bucket_id = 'laudos' and public.is_team_member(auth.uid()));
