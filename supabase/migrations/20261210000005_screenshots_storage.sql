-- ============================================================
-- AI Use-Case Tracker — private screenshot bucket + Storage RLS
--
-- Objects are keyed as  use-cases/<use_case_id>/<file>.<ext>  so the second
-- folder segment names the row that owns the image. Policies on
-- storage.objects are therefore a single lookup against use_cases, and the
-- database stays the security boundary: a signed URL only appears for a
-- caller the use_cases policies already allow.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'screenshots',
  'screenshots',
  false,
  2097152,                                  -- 2 MB
  array['image/png','image/jpeg','image/webp']
)
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Read: the author of the use case, or any manager.
drop policy if exists screenshots_select_owner_or_manager on storage.objects;
create policy screenshots_select_owner_or_manager on storage.objects
  for select to authenticated
  using (
    bucket_id = 'screenshots'
    and exists (
      select 1
      from public.use_cases uc
      where uc.id::text = (storage.foldername(name))[2]
        and (uc.user_id = auth.uid() or public.is_manager())
    )
  );

-- Insert: the author only, into the folder of a use case they own.
drop policy if exists screenshots_insert_own on storage.objects;
create policy screenshots_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'screenshots'
    and exists (
      select 1
      from public.use_cases uc
      where uc.id::text = (storage.foldername(name))[2]
        and uc.user_id = auth.uid()
    )
  );

-- Update (replace overwrites in place if a key is ever reused): author only.
drop policy if exists screenshots_update_own on storage.objects;
create policy screenshots_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'screenshots'
    and exists (
      select 1
      from public.use_cases uc
      where uc.id::text = (storage.foldername(name))[2]
        and uc.user_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'screenshots'
    and exists (
      select 1
      from public.use_cases uc
      where uc.id::text = (storage.foldername(name))[2]
        and uc.user_id = auth.uid()
    )
  );

-- Delete: author only. A manager can view but never remove the image.
drop policy if exists screenshots_delete_own on storage.objects;
create policy screenshots_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'screenshots'
    and exists (
      select 1
      from public.use_cases uc
      where uc.id::text = (storage.foldername(name))[2]
        and uc.user_id = auth.uid()
    )
  );
