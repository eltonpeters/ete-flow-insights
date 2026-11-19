DROP POLICY IF EXISTS "Equipe envia laudos" ON storage.objects;
DROP POLICY IF EXISTS "Equipe lê laudos" ON storage.objects;
DROP POLICY IF EXISTS "Usuários logados enviam laudos" ON storage.objects;
DROP POLICY IF EXISTS "Usuários logados leem laudos" ON storage.objects;

CREATE POLICY "Equipe envia laudos na própria pasta" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'laudos'
  AND (storage.foldername(name))[1] = (select auth.uid()::text)
  AND public.is_team_member((select auth.uid()))
);

CREATE POLICY "Equipe lê laudos de coletas visíveis" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'laudos'
  AND public.is_team_member((select auth.uid()))
  AND (
    owner_id = (select auth.uid()::text)
    OR EXISTS (SELECT 1 FROM public.collections c WHERE c.report_file_path = storage.objects.name)
  )
);