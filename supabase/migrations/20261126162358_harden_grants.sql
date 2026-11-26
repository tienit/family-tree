-- =============================================================================
-- Siết quyền sau khi chạy advisor
-- =============================================================================

-- 1) Project còn dùng quyền mặc định kiểu cũ: bảng tạo trong public tự cấp mọi quyền
--    (kể cả TRUNCATE, không bị RLS chặn) cho anon/authenticated.
--    Thu hồi các quyền thừa trên bảng hiện có.
revoke truncate, references, trigger
  on public.members, public.marriages, public.profiles, public.app_settings
  from authenticated;

-- 2) Chuyển sang mặc định an toàn (theo docs "Securing your API"):
--    bảng/hàm tạo sau này KHÔNG tự mở ra Data API, phải GRANT rõ ràng trong migration.
alter default privileges for role postgres in schema public
  revoke select, insert, update, delete, truncate, references, trigger on tables
  from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke usage, select on sequences from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke execute on functions from public;

-- 3) Advisor "multiple permissive policies": gộp 2 policy UPDATE của profiles thành 1.
--    Trigger profiles_guard vẫn đảm bảo người thường chỉ đổi được full_name của mình.
drop policy "Sửa profile của mình" on public.profiles;
drop policy "Admin sửa mọi profile" on public.profiles;

create policy "Sửa profile của mình, admin sửa mọi profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));
