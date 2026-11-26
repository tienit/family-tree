-- =============================================================================
-- Ảnh đại diện thành viên (Supabase Storage)
--
-- Bucket "avatars" để PRIVATE: ảnh gia đình không xem được bằng link công khai.
-- App lấy ảnh bằng signed URL (link có hạn) sau khi người dùng đã đăng nhập.
--   - Thành viên đã duyệt: xem ảnh.
--   - Admin: tải lên / thay / xóa ảnh.
-- Giới hạn 2 MB, chỉ nhận JPG/PNG/WebP.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Thành viên đã duyệt xem ảnh đại diện"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (select private.is_active()));

-- Thay ảnh (upsert) cần đủ cả INSERT + SELECT + UPDATE.
create policy "Admin tải ảnh đại diện lên"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (select private.is_admin()));

create policy "Admin thay ảnh đại diện"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (select private.is_admin()))
  with check (bucket_id = 'avatars' and (select private.is_admin()));

create policy "Admin xóa ảnh đại diện"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (select private.is_admin()));
