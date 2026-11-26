-- =============================================================================
-- Cây Gia Phả – schema ban đầu
--
-- Bảng:
--   members      người trong cây (cha/mẹ trỏ về chính bảng này)
--   marriages    quan hệ vợ chồng
--   profiles     tài khoản đăng nhập (1-1 với auth.users), vai trò + trạng thái duyệt
--   app_settings 1 dòng cấu hình chung của dòng tộc
--
-- Phân quyền:
--   - Chỉ người đã đăng nhập VÀ được duyệt (status = 'active') mới đọc được cây.
--   - Chỉ admin được thêm/sửa/xóa thành viên, quan hệ, cài đặt, duyệt tài khoản.
--   - Người dùng chỉ sửa được tên hiển thị của chính mình.
--   - Không cấp quyền gì cho anon (khách chưa đăng nhập).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Schema "private": chứa hàm nội bộ, KHÔNG mở ra Data API.
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;


-- -----------------------------------------------------------------------------
-- Hàm dùng chung: tự cập nhật cột updated_at
-- -----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- =============================================================================
-- members: người trong cây gia phả
-- =============================================================================
create table public.members (
  id            bigint generated always as identity primary key,
  full_name     text        not null check (length(trim(full_name)) > 0),
  nickname      text,
  gender        text        not null check (gender in ('male', 'female')),

  -- Ngày sinh / ngày mất (dương lịch) cho phép nhập thiếu: chỉ năm, năm + tháng, hoặc đủ ngày.
  birth_year    smallint    check (birth_year between 1 and 3000),
  birth_month   smallint    check (birth_month between 1 and 12),
  birth_day     smallint    check (birth_day between 1 and 31),
  is_deceased   boolean     not null default false,
  death_year    smallint    check (death_year between 1 and 3000),
  death_month   smallint    check (death_month between 1 and 12),
  death_day     smallint    check (death_day between 1 and 31),

  -- Ngày giỗ theo âm lịch (lặp lại hằng năm nên không cần năm).
  gio_lunar_day   smallint  check (gio_lunar_day between 1 and 30),
  gio_lunar_month smallint  check (gio_lunar_month between 1 and 12),
  gio_lunar_leap  boolean   not null default false, -- giỗ rơi vào tháng nhuận

  generation    smallint    not null default 1 check (generation >= 1),
  birth_order   smallint    check (birth_order >= 1),
  father_id     bigint      references public.members (id) on delete set null,
  mother_id     bigint      references public.members (id) on delete set null,
  occupation    text,
  burial_place  text,
  bio           text,
  avatar_path   text,       -- đường dẫn file trong bucket "avatars"
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint members_not_own_father check (father_id is null or father_id <> id),
  constraint members_not_own_mother check (mother_id is null or mother_id <> id),
  -- Có ngày thì phải có tháng, có tháng thì phải có năm; và ngày phải tồn tại (vd không có 30/02).
  constraint members_birth_partial check (
    (birth_month is null or birth_year is not null) and (birth_day is null or birth_month is not null)
  ),
  constraint members_death_partial check (
    (death_month is null or death_year is not null) and (death_day is null or death_month is not null)
  ),
  constraint members_birth_valid_day check (
    birth_day is null
    or birth_day <= extract(day from make_date(birth_year, birth_month, 1) + interval '1 month - 1 day')
  ),
  constraint members_death_valid_day check (
    death_day is null
    or death_day <= extract(day from make_date(death_year, death_month, 1) + interval '1 month - 1 day')
  ),
  -- So sánh phần đã biết: (năm, tháng, ngày) của ngày mất không được trước ngày sinh.
  constraint members_death_after_birth check (
    death_year is null or birth_year is null
    or (death_year, coalesce(death_month, 12), coalesce(death_day, 31))
       >= (birth_year, coalesce(birth_month, 1), coalesce(birth_day, 1))
  ),
  constraint members_gio_pair check ((gio_lunar_day is null) = (gio_lunar_month is null)),
  constraint members_death_info_requires_deceased check (
    is_deceased or (death_year is null and gio_lunar_day is null)
  )
);

comment on table  public.members is 'Người trong cây gia phả.';
comment on column public.members.generation is 'Đời thứ mấy. Tự tính = đời của cha (hoặc mẹ) + 1 nếu có cha/mẹ.';
comment on column public.members.birth_order is 'Con thứ mấy trong gia đình (để sắp xếp anh/chị/em).';

-- Postgres không tự tạo index cho khóa ngoại: thêm để tra con cái nhanh.
create index members_father_id_idx on public.members (father_id);
create index members_mother_id_idx on public.members (mother_id);
create index members_generation_idx on public.members (generation);

create trigger members_set_updated_at
  before update on public.members
  for each row execute function private.set_updated_at();


-- Kiểm tra cha/mẹ hợp lệ + tự tính "Đời".
create or replace function private.members_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_gen smallint;
begin
  -- Cha phải là nam, mẹ phải là nữ.
  if new.father_id is not null and not exists (
    select 1 from public.members where id = new.father_id and gender = 'male'
  ) then
    raise exception 'Cha phải là thành viên nam' using errcode = 'check_violation';
  end if;

  if new.mother_id is not null and not exists (
    select 1 from public.members where id = new.mother_id and gender = 'female'
  ) then
    raise exception 'Mẹ phải là thành viên nữ' using errcode = 'check_violation';
  end if;

  -- Chặn vòng lặp: không được chọn con/cháu của chính mình làm cha/mẹ.
  if tg_op = 'UPDATE' and (new.father_id is not null or new.mother_id is not null) then
    if exists (
      with recursive ancestors(id) as (
        select unnest(array[new.father_id, new.mother_id])
        union
        select p.parent_id
        from ancestors a
        join public.members m on m.id = a.id
        cross join lateral unnest(array[m.father_id, m.mother_id]) as p(parent_id)
        where p.parent_id is not null
      )
      select 1 from ancestors where id = new.id
    ) then
      raise exception 'Không thể chọn con cháu của chính người này làm cha/mẹ'
        using errcode = 'check_violation';
    end if;
  end if;

  -- Đời = đời của cha + 1 (không có cha thì theo mẹ). Gốc cây giữ đời nhập tay.
  select generation into parent_gen from public.members where id = new.father_id;
  if parent_gen is null then
    select generation into parent_gen from public.members where id = new.mother_id;
  end if;
  if parent_gen is not null then
    new.generation := parent_gen + 1;
  end if;

  return new;
end;
$$;

create trigger members_before_write
  before insert or update of father_id, mother_id, generation, gender on public.members
  for each row execute function private.members_before_write();


-- Khi đời của một người đổi thì cập nhật lại đời cho con cháu.
create or replace function private.members_cascade_generation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.members
     set generation = new.generation + 1
   where (father_id = new.id or (father_id is null and mother_id = new.id))
     and generation is distinct from new.generation + 1;
  return null;
end;
$$;

create trigger members_cascade_generation
  after update of generation on public.members
  for each row
  when (old.generation is distinct from new.generation)
  execute function private.members_cascade_generation();


-- =============================================================================
-- marriages: quan hệ vợ chồng
-- =============================================================================
create table public.marriages (
  id             bigint generated always as identity primary key,
  husband_id     bigint      not null references public.members (id) on delete cascade,
  wife_id        bigint      not null references public.members (id) on delete cascade,
  status         text        not null default 'married'
                             check (status in ('married', 'divorced')),
  spouse_order   smallint    not null default 1 check (spouse_order >= 1), -- vợ cả = 1, vợ hai = 2...
  married_year   smallint    check (married_year between 1000 and 3000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint marriages_unique_pair unique (husband_id, wife_id),
  constraint marriages_not_self check (husband_id <> wife_id)
);

comment on table public.marriages is 'Quan hệ vợ chồng. status = divorced hiển thị thẻ đen (vợ/chồng cũ).';

-- husband_id đã có index nhờ unique (husband_id, wife_id); thêm cho wife_id.
create index marriages_wife_id_idx on public.marriages (wife_id);

create trigger marriages_set_updated_at
  before update on public.marriages
  for each row execute function private.set_updated_at();

create or replace function private.marriages_check_genders()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.members where id = new.husband_id and gender = 'male') then
    raise exception 'Chồng phải là thành viên nam' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.members where id = new.wife_id and gender = 'female') then
    raise exception 'Vợ phải là thành viên nữ' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger marriages_check_genders
  before insert or update of husband_id, wife_id on public.marriages
  for each row execute function private.marriages_check_genders();


-- =============================================================================
-- profiles: tài khoản đăng nhập
-- =============================================================================
create table public.profiles (
  id          uuid        primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text        not null default '',
  role        text        not null default 'user'    check (role in ('admin', 'user')),
  status      text        not null default 'pending' check (status in ('pending', 'active', 'locked')),
  member_id   bigint      unique references public.members (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table  public.profiles is 'Tài khoản. Tạo tự động khi đăng ký (trigger trên auth.users).';
comment on column public.profiles.member_id is 'Người trong cây ứng với tài khoản này (thẻ "Đó là bạn :)").';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();


-- Hàm kiểm tra quyền, dùng trong RLS.
-- SECURITY DEFINER để đọc profiles mà không bị chính RLS của profiles chặn (tránh đệ quy).
-- Đặt trong schema private nên không gọi được qua Data API.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status = 'active'
  );
$$;

create or replace function private.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and status = 'active'
  );
$$;

revoke all on function private.is_admin()  from public, anon;
revoke all on function private.is_active() from public, anon;
grant execute on function private.is_admin()  to authenticated;
grant execute on function private.is_active() to authenticated;


-- Người không phải admin chỉ được đổi full_name của chính mình.
-- Đồng thời không cho hạ quyền/khóa admin cuối cùng (tránh mất quyền quản trị).
create or replace function private.profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- auth.uid() null = chạy từ SQL Editor / server: cho phép (để cứu hộ khi cần).
  if (select auth.uid()) is not null and not private.is_admin() then
    if new.role      is distinct from old.role
    or new.status    is distinct from old.status
    or new.member_id is distinct from old.member_id
    or new.email     is distinct from old.email
    or new.id        is distinct from old.id then
      raise exception 'Bạn chỉ được đổi tên hiển thị của mình'
        using errcode = 'insufficient_privilege';
    end if;
  end if;

  if old.role = 'admin' and old.status = 'active'
     and (new.role <> 'admin' or new.status <> 'active')
     and not exists (
       select 1 from public.profiles
       where id <> old.id and role = 'admin' and status = 'active'
     ) then
    raise exception 'Phải còn ít nhất một quản trị viên đang hoạt động'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger profiles_guard
  before update on public.profiles
  for each row execute function private.profiles_guard();


-- Khi có người đăng ký: tạo profile.
-- Người đầu tiên thành admin (đã duyệt); những người sau ở trạng thái chờ duyệt.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  has_admin boolean;
begin
  -- Khóa để 2 người đăng ký cùng lúc không cùng thành admin.
  perform pg_advisory_xact_lock(hashtext('gia_pha_first_admin'));

  select exists (select 1 from public.profiles where role = 'admin') into has_admin;

  insert into public.profiles (id, email, full_name, role, status)
  values (
    new.id,
    new.email,
    -- full_name trong metadata do người dùng tự nhập: CHỈ dùng làm tên hiển thị, không dùng để phân quyền.
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    case when has_admin then 'user' else 'admin' end,
    case when has_admin then 'pending' else 'active' end
  );
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();


-- =============================================================================
-- app_settings: đúng 1 dòng cấu hình chung
-- =============================================================================
create table public.app_settings (
  id                boolean     primary key default true check (id), -- chỉ cho phép 1 dòng
  family_name       text        not null default 'Dòng họ của tôi',
  default_view      text        not null default 'vertical'
                                check (default_view in ('vertical', 'lineage', 'mindmap')),
  auto_collapse     boolean     not null default false,
  show_death_dates  boolean     not null default true,
  updated_at        timestamptz not null default now()
);

insert into public.app_settings (id) values (true);

create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function private.set_updated_at();


-- =============================================================================
-- Quyền truy cập (GRANT) – bảng mới KHÔNG tự mở ra Data API, phải cấp rõ ràng.
-- GRANT quyết định role nào chạm được bảng; RLS bên dưới quyết định dòng nào.
-- =============================================================================
revoke all on public.members, public.marriages, public.profiles, public.app_settings from anon;

grant select, insert, update, delete on public.members      to authenticated;
grant select, insert, update, delete on public.marriages    to authenticated;
grant select, update                 on public.profiles     to authenticated;
grant select, update                 on public.app_settings to authenticated;

grant all on public.members, public.marriages, public.profiles, public.app_settings to service_role;


-- =============================================================================
-- Row Level Security
-- (select private.fn()) bọc trong select để Postgres chỉ tính 1 lần mỗi câu truy vấn.
-- =============================================================================
alter table public.members      enable row level security;
alter table public.marriages    enable row level security;
alter table public.profiles     enable row level security;
alter table public.app_settings enable row level security;

-- members ---------------------------------------------------------------------
create policy "Thành viên đã duyệt xem được cây"
  on public.members for select to authenticated
  using ((select private.is_active()));

create policy "Admin thêm thành viên"
  on public.members for insert to authenticated
  with check ((select private.is_admin()));

create policy "Admin sửa thành viên"
  on public.members for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admin xóa thành viên"
  on public.members for delete to authenticated
  using ((select private.is_admin()));

-- marriages -------------------------------------------------------------------
create policy "Thành viên đã duyệt xem quan hệ vợ chồng"
  on public.marriages for select to authenticated
  using ((select private.is_active()));

create policy "Admin thêm quan hệ vợ chồng"
  on public.marriages for insert to authenticated
  with check ((select private.is_admin()));

create policy "Admin sửa quan hệ vợ chồng"
  on public.marriages for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admin xóa quan hệ vợ chồng"
  on public.marriages for delete to authenticated
  using ((select private.is_admin()));

-- profiles --------------------------------------------------------------------
-- Ai cũng xem được profile của mình (kể cả đang chờ duyệt, để hiện thông báo); admin xem tất cả.
create policy "Xem profile của mình hoặc admin xem tất cả"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

-- Tự sửa profile của mình (trigger profiles_guard chỉ cho đổi full_name).
create policy "Sửa profile của mình"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Admin sửa mọi profile"
  on public.profiles for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- app_settings ----------------------------------------------------------------
create policy "Thành viên đã duyệt xem cài đặt"
  on public.app_settings for select to authenticated
  using ((select private.is_active()));

create policy "Admin sửa cài đặt"
  on public.app_settings for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
