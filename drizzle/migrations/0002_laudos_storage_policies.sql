
create policy "Usuários logados leem laudos" on storage.objects for select to authenticated using (bucket_id = 'laudos');
create policy "Usuários logados enviam laudos" on storage.objects for insert to authenticated with check (bucket_id = 'laudos');
create policy "Admin remove laudos" on storage.objects for delete to authenticated using (bucket_id = 'laudos' and public.has_role(auth.uid(),'admin'));
