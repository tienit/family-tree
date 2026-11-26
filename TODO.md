# TODO

_Cập nhật: 2026-11-27_

## Đã xong
- [x] Bước 1–3: khởi tạo dự án, khung giao diện (AppShell, sidebar, component dùng chung, trang `/ui`), migration Supabase (members, marriages, profiles, app_settings, bucket avatars, RLS + grant)
- [x] Bước 4: đăng nhập/đăng ký (`/login`), AuthProvider, `RequireAuth`, `RequireAdmin`, màn hình chờ duyệt/bị khóa
- [x] Bước 5: dashboard thống kê theo Đời + cây gia phả 3 chế độ (Dọc / Huyết thống / Mindmap), bảng chi tiết thành viên, trang `/demo`
- [x] Bước 6: quản lý thành viên (`/members`, chỉ admin): thêm/sửa/xóa kèm ảnh đại diện, gán cha/mẹ, quan hệ vợ chồng,
  `BranchEditor`, `MemberPool` + kéo thả, `ConfirmDialog`, `SelectField`, `dbErrors.ts`, trang `/demo/members`,
  nút "Sửa thông tin" từ trang cây (`?edit=id`). Build/lint/test (45/45) qua ngày 27/11
- [x] Bước 7: cài đặt & phân quyền (`/settings`, chỉ admin, commit `98fa41f`): 3 tab `?tab=display|accounts|backup`
  (hiển thị cây; duyệt/khóa/đổi vai trò/gắn tài khoản với người trong cây/gửi email đặt lại mật khẩu; sao lưu JSON),
  trang `/reset-password`, `/demo/settings`. Không cần migration mới. **Chưa xem trên trình duyệt**

## Đang dở
- [ ] Bước 8: Hồ sơ của tôi — **code xong, CHƯA commit, chưa xem trên trình duyệt**
  - `/me` (mọi người đã đăng nhập): đổi tên hiển thị (trigger `profiles_guard` chỉ cho đổi `full_name`), đổi mật khẩu,
    và "vị trí của tôi trong cây" (đời, dòng tổ tiên, cha mẹ, anh chị em, vợ/chồng, con, số hậu duệ; nút "Xem trên cây")
  - Chưa gắn `member_id` (hoặc người đó đã bị xóa) → hướng dẫn nhờ admin gắn ở `/settings?tab=accounts`
  - Hàm thuần `profile/position.ts` + test; trang `/demo/me` (thêm `?unlinked=1` để xem trường hợp chưa gắn)
  - Kiểm tra: `tsc -b`, lint, build qua; test 71/71 qua

## Bước tiếp theo
1. Xem `/demo/settings` và `/demo/me` trên trình duyệt (`npm run dev`), cả màn hình điện thoại
2. Commit "Bước 8: hồ sơ của tôi"
3. Kết nối Supabase thật và thử toàn bộ luồng (xem mục "Còn lại")

## Còn lại (màn hình/chức năng)
- [ ] Kết nối project Supabase thật: `supabase link`, push migration, thử luồng đăng ký (tài khoản đầu tiên = admin)
- [ ] Supabase Auth → URL Configuration: thêm `<domain>/reset-password` vào Redirect URLs (cả localhost khi dev)
- [ ] Supabase Auth → SMTP: cấu hình SMTP riêng; email mặc định của Supabase giới hạn rất thấp và có thể chỉ gửi được tới địa chỉ trong team project
- [ ] Deploy Vercel: thêm 2 biến `VITE_SUPABASE_*` (Production + Preview), cấu hình Site URL/Redirect URL trong Supabase Auth

## Vấn đề tồn đọng
- Luồng đăng ký (Bước 4), quản lý thành viên (Bước 6), duyệt tài khoản + email đặt lại mật khẩu (Bước 7) chưa được thử trên Supabase thật
- Chưa có chức năng khôi phục từ file sao lưu JSON (chỉ tải xuống)
- Không có nút "Mời người dùng" như design: tự tạo tài khoản cho người khác cần service_role key → cần Edge Function nếu muốn làm
- Build cảnh báo gói chính `index-*.js` ~720 kB (> 500 kB): cân nhắc tách thêm chunk
- Thư mục `supabase/` chưa link với project nào (`.temp` chỉ có `cli-latest`)
- `README.md` vẫn là mẫu của Vite, chưa viết lại cho dự án
- Cảnh báo LF → CRLF khi git chạm vào một số file (cân nhắc thêm `.gitattributes`)
