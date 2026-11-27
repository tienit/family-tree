# TODO

_Cập nhật: 2026-11-27 (cuối phiên)_

## Đã xong
- [x] Bước 1–3: khởi tạo dự án, khung giao diện (AppShell, sidebar, component dùng chung, trang `/ui`), migration Supabase (members, marriages, profiles, app_settings, bucket avatars, RLS + grant)
- [x] Bước 4: đăng nhập/đăng ký (`/login`), AuthProvider, `RequireAuth`, `RequireAdmin`, màn hình chờ duyệt/bị khóa
- [x] Bước 5: dashboard thống kê theo Đời + cây gia phả 3 chế độ (Dọc / Huyết thống / Mindmap), bảng chi tiết thành viên, trang `/demo`
- [x] Bước 6: quản lý thành viên (`/members`, chỉ admin): thêm/sửa/xóa kèm ảnh đại diện, quan hệ cha mẹ/vợ chồng, kéo thả, `/demo/members`
- [x] Bước 7: cài đặt & phân quyền (`/settings`, chỉ admin): tab hiển thị cây / tài khoản (duyệt, khóa, đổi vai trò, gắn với người trong cây, gửi email đặt lại mật khẩu) / sao lưu JSON; `/reset-password`; `/demo/settings`
- [x] Bước 8: hồ sơ của tôi (`/me`): đổi tên, đổi mật khẩu, vị trí trong cây (`profile/position.ts`); `/demo/me`
- [x] Code: `tsc -b`, lint, build qua; 71 test qua. Đã commit hết, nhánh `main` khớp `origin/main` (commit mới nhất `b7ed343`)
- [x] GitHub: đã push lên https://github.com/tienit/family-tree (public)
- [x] Supabase thật (project `family-tree`, ref `bwilqqusbgmwvovbyjgh`, Singapore): `.env.local` trỏ đúng, 4 migration đã áp dụng đủ, advisor bảo mật 0 cảnh báo
- [x] Trigger đăng ký đã kiểm tra bằng khối SQL rollback: người đầu tiên = admin, người sau = `user` + chờ duyệt, không nâng quyền được qua metadata, không khóa được admin cuối

## Đang dở
- [ ] **Deploy Vercel** (https://family-tree-blue-three.vercel.app/) — **đang hỏng, app sập khi mở (màn hình trắng)**
  - Dừng ở: bundle đang phục vụ `assets/index-DI_-S15e.js` (324699 byte, `Last-Modified` 00:29:31 UTC ngày 27/11) **không chứa** `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY`,
    nên `src/lib/supabase.ts` ném lỗi ngay lúc nạp. Lần kiểm tra cuối (00:34 UTC), sau khi bạn báo đã sửa biến và redeploy, domain **vẫn phục vụ đúng bản cũ**
  - Nguyên nhân chưa rõ, nghi: biến chưa đặt cho Production / sai tên, hoặc bản redeploy là Preview / build lỗi / chưa promote
  - Cách xác nhận khi đã sửa: tải `/` → lấy tên file `index-*.js` → bundle phải chứa `bwilqqusbgmwvovbyjgh.supabase.co` và tên file phải khác `index-DI_-S15e.js`
  - Nếu cần build lại chắc chắn: đẩy một commit nhỏ lên `main` để Vercel build Production từ Git
- [ ] Vụ "đã đăng ký nhưng DB trống": `auth.users` và `profiles` của `family-tree` đều **0 dòng** (kiểm tra 2 lần). Có thể đã đăng ký ở project khác (`idea-vault`, ref `uwwrhodedmpjwspykkto`) hoặc `npm run dev` chưa nạp lại `.env.local`. Chưa làm rõ

## Bước tiếp theo
1. Sửa cho bản Vercel Production nhúng đúng hai biến `VITE_SUPABASE_*` (xem mục "Đang dở"), rồi kiểm tra lại bundle
2. Supabase → Authentication → URL Configuration: Site URL = `https://family-tree-blue-three.vercel.app`; Redirect URLs thêm `<domain>/reset-password` và `http://localhost:5173/reset-password`
3. Authentication → Sign In / Providers → Email: quyết định bật/tắt "Confirm email"; mật khẩu tối thiểu 8 (khớp `MIN_PASSWORD` trong `features/auth/schemas.ts`)
4. Đăng ký tài khoản admin đầu tiên bằng **email thật của chủ dòng họ** trên bản Vercel, rồi kiểm tra `profiles` có đúng 1 dòng `admin/active`; thử tài khoản thứ hai (chờ duyệt → admin duyệt)
5. Xem `/demo/settings` và `/demo/me` trên trình duyệt (`npm run dev`), cả màn hình điện thoại
6. Nhập dữ liệu thật ở `/members`, thử ảnh đại diện, kéo thả, vợ chồng nhiều người trên Supabase thật

## Còn lại (chưa làm)
- [ ] Supabase Auth → SMTP riêng (email mặc định giới hạn rất thấp và có thể chỉ gửi được tới địa chỉ trong team project) để email đặt lại mật khẩu chạy thật
- [ ] Khôi phục dữ liệu từ file sao lưu JSON (hiện chỉ có tải xuống)
- [ ] `supabase link` cho thư mục `supabase/` (cần `npx supabase login`; chỉ cần khi muốn push migration bằng CLI)
- [ ] Viết lại `README.md` (đang là mẫu của Vite, hiện ra trên trang GitHub)
- [ ] Thêm `.gitattributes` để hết cảnh báo LF → CRLF

## Vấn đề tồn đọng
- Connector Vercel bị 403 với scope `tienits-projects` dù đã duyệt `authorize_team_access` hai lần → deploy/biến môi trường phải làm tay trên vercel.com; Claude không xem được trạng thái deployment
- Chưa có luồng nào từ Bước 4 trở đi được thử end-to-end trên Supabase thật (đăng ký, duyệt, quản lý thành viên, email đặt lại mật khẩu)
- Không có nút "Mời người dùng" như design: tạo tài khoản cho người khác cần service_role key → cần Edge Function nếu muốn làm
- Gói JS chính `index-*.js` ~720 kB (> 500 kB), build có cảnh báo: cân nhắc tách thêm chunk
- Repo GitHub là **public**: không được commit `.env.local` hay secret nào (hiện `.gitignore` đã chặn `.env*` trừ `.env.example`)
