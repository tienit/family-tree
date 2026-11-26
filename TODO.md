# TODO

_Cập nhật: 2026-11-27_

## Đã xong
- [x] Bước 1–3: khởi tạo dự án, khung giao diện (AppShell, sidebar, component dùng chung, trang `/ui`), migration Supabase (members, marriages, profiles, app_settings, bucket avatars, RLS + grant)
- [x] Bước 4: đăng nhập/đăng ký (`/login`), AuthProvider, `RequireAuth`, `RequireAdmin`, màn hình chờ duyệt/bị khóa
- [x] Bước 5: dashboard thống kê theo Đời + cây gia phả 3 chế độ (Dọc / Huyết thống / Mindmap), bảng chi tiết thành viên, trang `/demo`
- [x] Bước 6: quản lý thành viên (`/members`, chỉ admin): thêm/sửa/xóa kèm ảnh đại diện, gán cha/mẹ, quan hệ vợ chồng,
  `BranchEditor`, `MemberPool` + kéo thả, `ConfirmDialog`, `SelectField`, `dbErrors.ts`, trang `/demo/members`,
  nút "Sửa thông tin" từ trang cây (`?edit=id`). Build/lint/test (45/45) qua ngày 27/11

## Đang dở
- (không có)

## Bước tiếp theo
1. Chạy thử `/members` (hoặc `/demo/members`) trên trình duyệt: thêm/sửa/xóa, ảnh đại diện, kéo thả, vợ chồng nhiều người
2. Bước 7: Cài đặt (`SettingsPage`: tab Hiển thị cây, Tài khoản & Phân quyền — duyệt/khóa user, đổi vai trò; Sao lưu)
   theo design `../stitch/screens/cai-dat-phan-quyen.html`
3. Bước 7: Hồ sơ của tôi (`MyProfilePage`: xem vị trí của mình trong cây, đổi tên hiển thị)

## Còn lại (màn hình/chức năng)
- [ ] Cài đặt & phân quyền (Bước 7)
- [ ] Hồ sơ của tôi (Bước 7)
- [ ] Kết nối project Supabase thật: `supabase link`, push migration, thử luồng đăng ký (tài khoản đầu tiên = admin)
- [ ] Deploy Vercel: thêm 2 biến `VITE_SUPABASE_*` (Production + Preview), cấu hình Site URL/Redirect URL trong Supabase Auth

## Vấn đề tồn đọng
- Luồng đăng ký (Bước 4) và trang quản lý thành viên (Bước 6) chưa được thử trên Supabase thật
- Build cảnh báo gói chính `index-*.js` ~717 kB (> 500 kB): cân nhắc tách thêm chunk
- Thư mục `supabase/` chưa link với project nào (`.temp` chỉ có `cli-latest`)
- `README.md` vẫn là mẫu của Vite, chưa viết lại cho dự án
- Cảnh báo LF → CRLF khi git chạm vào một số file (cân nhắc thêm `.gitattributes`)
