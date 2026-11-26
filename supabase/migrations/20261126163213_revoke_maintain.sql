-- =============================================================================
-- Thu hồi quyền MAINTAIN (mới có từ Postgres 17) mà migration harden_grants bỏ sót.
-- MAINTAIN cho phép VACUUM / ANALYZE / REINDEX / CLUSTER / LOCK TABLE: app không cần.
-- =============================================================================

revoke maintain
  on public.members, public.marriages, public.profiles, public.app_settings
  from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke maintain on tables from anon, authenticated, service_role;
