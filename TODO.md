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
- [ ] Bước 7: Cài đặt & phân quyền — **code xong, CHƯA commit, chưa xem trên trình duyệt**
  - `/settings` chỉ admin (menu "Cài đặt" ẩn với user thường), 3 tab qua `?tab=display|accounts|backup`:
    - Hiển thị cây: tên dòng họ, chế độ xem mặc định, thu gọn nhánh xa, hiện ngày mất; "Khôi phục chuẩn" giữ nguyên tên dòng họ
    - Tài khoản: duyệt / từ chối / khóa / mở khóa, đổi vai trò (có xác nhận), gắn tài khoản với người trong cây (`member_id`),
      lọc theo trạng thái + tìm không dấu, phân trang 10 dòng, nút 🔑 gửi email đặt lại mật khẩu, khung "Chép link đăng ký"
    - Sao lưu: tải file JSON (members, marriages, app_settings; không gồm ảnh và tài khoản)
  - Trang `/reset-password` (mở từ email) + AuthProvider tự chuyển tới đó khi nhận sự kiện `PASSWORD_RECOVERY`
  - `features/auth/formParts.tsx` (tách FormError, SubmitButton từ AuthPage), trang `/demo/settings` với tài khoản mẫu
  - Kiểm tra 27/11: `tsc -b`, lint, build qua; test 66/66 qua (thêm test cho accounts, backup, settingsSchema, newPasswordSchema)
  - Không cần migration mới (dùng sẵn RLS + trigger `profiles_guard`)

## Bước tiếp theo
1. Xem `/demo/settings` trên trình duyệt (`npm run dev`): 3 tab, điện thoại (bảng chuyển thành thẻ), tải file sao lưu
2. Commit "Bước 7: cài đặt & phân quyền ..."
3. Bước 8: Hồ sơ của tôi (`MyProfilePage`: xem vị trí của mình trong cây, đổi tên hiển thị)

## Còn lại (màn hình/chức năng)
- [ ] Hồ sơ của tôi (Bước 8)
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
