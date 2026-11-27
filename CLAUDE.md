# Cây Gia Phả (gia-pha)

## Mục đích
Web app quản lý gia phả dòng họ: xem cây gia phả, thống kê theo Đời, admin nhập/sửa thành viên và quan hệ.
Người dùng đăng ký → chờ admin duyệt mới vào được app. Tài khoản đầu tiên tự thành admin.

## Tech stack
- Vite 8 + React 19 + TypeScript 7, React Router 8 (data router, `lazy` cho trang nặng)
- TanStack Query (cache dữ liệu), react-hook-form + zod (form)
- @xyflow/react + @dagrejs/dagre (vẽ cây), @dnd-kit/core (kéo thả ở trang thành viên)
- Tailwind v3 + @tailwindcss/forms, theme chép từ Stitch "Kinfolk & Roots" (`../stitch/DESIGN.md`)
- Supabase: Postgres + Auth + Storage (bucket `avatars` private); deploy frontend lên Vercel (SPA rewrite)
- Lint: oxlint. Test: Vitest

## Lệnh thường dùng
- Dev: `npm run dev` · Build: `npm run build` (gồm `tsc -b`) · Lint: `npm run lint` · Test: `npm test`
- PowerShell bị chặn script → dùng `npm.cmd ...`
- Biến môi trường: copy `.env.example` → `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`)

## Cấu trúc thư mục
- `src/auth/` : AuthProvider (phiên + profile), `RequireAuth`, `RequireAdmin`, màn hình chờ duyệt/bị khóa
- `src/components/layout/` : AppShell, Sidebar, TopHeader, `navItems.ts` (menu, `adminOnly`)
- `src/components/ui/` : component dùng chung (Button, Badge, Drawer, Toast, ConfirmDialog, TextField, SelectField…)
- `src/features/<tên>/` : mỗi màn hình một thư mục
  - `auth/` đăng nhập/đăng ký, `/reset-password` · `dashboard/` thống kê + cây · `members/` quản lý thành viên (admin)
  - `settings/` cài đặt & phân quyền (admin): tab hiển thị, tài khoản, sao lưu JSON; hàm thuần ở `accounts.ts`, `backup.ts`
  - `tree/` lõi cây dùng chung: `model.ts` (hàm thuần), `layout.ts` (dagre), `useFamilyData.ts`, Avatar
  - `profile/` hồ sơ của tôi (`/me`): đổi tên/mật khẩu, vị trí trong cây (`position.ts` hàm thuần)
- `src/lib/` : `supabase.ts` (client), `queryClient.ts`, `dbErrors.ts` (dịch lỗi DB sang tiếng Việt)
- `src/types/database.ts` : kiểu sinh từ Supabase (không sửa tay) · `src/types/db.ts` : alias dùng trong app
- `supabase/migrations/` : schema, RLS, grant
- `../stitch/screens/*.html` : design gốc từng màn hình (tham khảo khi làm UI)

## Mô hình dữ liệu (tóm tắt)
- `members`: cha/mẹ (`father_id`, `mother_id`), ngày sinh/mất có thể thiếu ngày/tháng, giỗ âm lịch, đời (trigger tự tính/lan truyền)
- `marriages`: quan hệ vợ chồng (trigger kiểm tra giới tính), một người có thể nhiều vợ/chồng
- `profiles`: vai trò `admin`/`user`, trạng thái duyệt; `app_settings`: cài đặt chung
- Hàm phân quyền nằm ở schema `private` (`is_admin()`, `is_active()`)

## Quy ước code
- Toàn bộ UI text, comment, commit message viết **tiếng Việt**
- Dùng token màu/chữ/khoảng cách của theme (`bg-surface-container`, `font-title-md`, `p-space-xl`…), không hard-code màu
- Logic cây/quan hệ viết thành hàm thuần trong `features/tree/model.ts` và có test kèm (`*.test.ts`)
- Gọi Supabase + mutation gom trong `features/<tên>/api.ts`, dùng TanStack Query; lỗi hiển thị qua `dbErrorMessage()`
- Ràng buộc DB mới → thêm câu dịch tương ứng vào `lib/dbErrors.ts` (theo tên constraint)
- Trang mới nặng → khai báo `lazy` trong `App.tsx`; trang admin bọc trong `RequireAdmin`
- Trạng thái chọn/mở form để trên URL (`?focus=id`, `?edit=id`)
- Đổi schema → tạo migration mới trong `supabase/migrations/`, rồi sinh lại `src/types/database.ts`
- Không thêm thư viện mới nếu chưa hỏi

## Quyết định kiến trúc đã chốt
- Không có backend riêng: frontend gọi thẳng Supabase, bảo mật hoàn toàn bằng RLS + grant tối thiểu; **không cấp quyền cho `anon`**
- Chỉ dùng publishable key ở frontend; tuyệt đối không đưa secret/service_role key vào biến `VITE_*`
- Đọc dữ liệu theo trang để vượt giới hạn 1000 dòng/truy vấn của Supabase
- Vợ/chồng từ ngoài vào được gom với người trong họ thành "đơn vị gia đình"; dâu/rể lấy đời theo người trong họ
- Layout dagre tắt bước tối ưu thứ tự để giữ đúng thứ tự anh/chị/em
- Ảnh đại diện: thu nhỏ còn 512px trước khi tải lên, bucket private, xem qua signed URL
- Không tự tạo/mời tài khoản (cần service_role): người thân tự đăng ký, admin duyệt ở `/settings?tab=accounts`
- Quên mật khẩu: admin bấm gửi email đặt lại (`resetPasswordForEmail`), link mở `/reset-password` (ngoài RequireAuth)
- Biến `VITE_*` được Vite **nhúng lúc build**: thêm/sửa biến trên Vercel phải redeploy (bỏ build cache) mới có tác dụng. Thiếu biến thì `lib/supabase.ts` ném lỗi, app trắng màn hình
- Kiểm tra bản deploy: tải `index-*.js` từ domain, bundle phải chứa `bwilqqusbgmwvovbyjgh.supabase.co` (không chứa `sb_secret_`/`service_role`)
- **Không đăng ký tài khoản thử trên project Supabase thật**: người đầu tiên tự thành admin. Muốn thử trigger/RLS thì chạy khối SQL `do $$ ... raise exception ... $$` để luôn rollback
- Repo là **public**: không ghi mật khẩu, email cá nhân hay key bí mật vào bất kỳ file nào (kể cả TODO.md, CLAUDE.md, commit message)
- Tạo tài khoản/nạp dữ liệu trên DB thật khi cần (đã làm một lần): chạy SQL qua Supabase MCP. Tạo user = insert `auth.users` (mật khẩu `extensions.crypt(..., extensions.gen_salt('bf'))`, `email_confirmed_at = now()`, các cột `*_token`/`email_change`/`phone_change` đặt `''` không để null) + một dòng `auth.identities` (`provider='email'`, `provider_id = id::text`); trigger `handle_new_user` tự tạo `profiles`. Dữ liệu nhiều dòng: gói trong một câu lệnh (tự rollback nếu lỗi), tạo `members` cha mẹ trước con, dâu/rể gán `generation` bằng đời của người phối ngẫu; `generation` của con do trigger tự tính
- DB thật đang có dữ liệu mẫu hư cấu (51 người "Dòng họ Nguyễn Đình"), xóa trước khi nhập dòng họ thật; dữ liệu này chưa lưu trong repo
- Hạ tầng: Supabase project `family-tree` (ref `bwilqqusbgmwvovbyjgh`), GitHub `tienit/family-tree` (public, nhánh `main`), Vercel `family-tree-blue-three.vercel.app`; connector Vercel không dùng được (403) nên deploy/biến môi trường làm tay
- Git trên máy này cần `http.sslBackend=schannel` (đã đặt trong cấu hình riêng của repo) nếu không báo lỗi chứng chỉ SSL; không có `gh`
- Route chỉ có khi dev: `/ui` (bộ component), `/demo`, `/demo/members`, `/demo/settings`, `/demo/me` (dữ liệu mẫu, không cần đăng nhập)

## Cách làm việc
- Làm theo từng "Bước" (xem `TODO.md`), mỗi lượt một màn hình/chức năng
- Nêu kế hoạch (file sẽ tạo/sửa), chờ duyệt rồi mới code
- Xong việc: `npm run build`, `npm run lint`, `npm test` đều qua → cập nhật `TODO.md`
- Commit message dạng `Bước N: <tóm tắt>` + gạch đầu dòng chi tiết
