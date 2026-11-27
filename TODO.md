# TODO

_Cập nhật: 2026-11-27 (cuối phiên)_

## Đã xong
- [x] Bước 1–3: khởi tạo dự án, khung giao diện (AppShell, sidebar, component dùng chung, trang `/ui`), migration Supabase (members, marriages, profiles, app_settings, bucket avatars, RLS + grant)
- [x] Bước 4: đăng nhập/đăng ký (`/login`), AuthProvider, `RequireAuth`, `RequireAdmin`, màn hình chờ duyệt/bị khóa
- [x] Bước 5: dashboard thống kê theo Đời + cây gia phả 3 chế độ (Dọc / Huyết thống / Mindmap), bảng chi tiết thành viên, trang `/demo`
- [x] Bước 6: quản lý thành viên (`/members`, chỉ admin): thêm/sửa/xóa kèm ảnh đại diện, quan hệ cha mẹ/vợ chồng, kéo thả, `/demo/members`
- [x] Bước 7: cài đặt & phân quyền (`/settings`, chỉ admin): tab hiển thị cây / tài khoản (duyệt, khóa, đổi vai trò, gắn với người trong cây, gửi email đặt lại mật khẩu) / sao lưu JSON; `/reset-password`; `/demo/settings`
- [x] Bước 8: hồ sơ của tôi (`/me`): đổi tên, đổi mật khẩu, vị trí trong cây (`profile/position.ts`); `/demo/me`
- [x] Code: `tsc -b`, lint, build qua (build lại ngày 27/11); 71 test qua. Cây làm việc sạch, `main` khớp `origin/main` (commit mới nhất `cb743d1`)
- [x] GitHub: https://github.com/tienit/family-tree (public)
- [x] Supabase thật (project `family-tree`, ref `bwilqqusbgmwvovbyjgh`, Singapore): `.env.local` trỏ đúng, 4 migration đã áp dụng, advisor bảo mật 0 cảnh báo
- [x] Trigger đăng ký đã kiểm tra bằng khối SQL rollback: người đầu tiên = admin, người sau = `user` + chờ duyệt, không nâng quyền qua metadata, không khóa được admin cuối
- [x] **Tài khoản Admin đã tạo trên Supabase thật** (bằng SQL vào `auth.users` + `auth.identities`; email của chủ dự án, mật khẩu do chủ dự án đặt, **không ghi vào repo**): `role=admin`, `status=active`, email đã xác nhận. Đã thử đăng nhập qua API Auth thành công (chưa thử qua giao diện)
- [x] **Dữ liệu mẫu đã nạp vào DB thật** (bằng SQL, một câu lệnh nên atomic): 51 thành viên hư cấu "Dòng họ Nguyễn Đình", 5 đời (2/6/17/18/8), 18 quan hệ vợ chồng; có người đã mất kèm giỗ âm lịch, người thiếu ngày/năm sinh, một người hai vợ (vợ đầu `divorced`). Dữ liệu này **không có trong repo** (không có `supabase/seed.sql`)

## Đang dở
- [ ] **Deploy Vercel** (https://family-tree-blue-three.vercel.app/) — **vẫn hỏng, app sập khi mở (màn hình trắng)**
  - Dừng ở: lần kiểm tra cuối (01:09 UTC ngày 27/11, ~5 phút sau khi push `cb743d1`) domain **vẫn phục vụ** `assets/index-DI_-S15e.js` (324699 byte, `Last-Modified` 00:29:31 UTC),
    bundle này **không chứa** `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` nên `src/lib/supabase.ts` ném lỗi lúc nạp. Bundle build local là `index-B68wXtIT.js` (721 kB), khác hẳn → bản Vercel có thể không build từ code hiện tại
  - Chưa rõ nguyên nhân: biến chưa đặt cho Production / sai tên; hoặc repo chưa nối tự động nên push không kích hoạt build; hoặc build lỗi; hoặc domain trỏ về deployment cũ
  - Cần chủ dự án cung cấp (Claude không xem được vì connector Vercel bị 403): trạng thái dòng deployment trên cùng (Ready/Error, Production/Preview, commit), Build Logs nếu lỗi, và **tên + môi trường đã tick** của hai biến
  - Cách xác nhận khi đã sửa: tải `/` → lấy tên file `index-*.js` → bundle phải chứa `bwilqqusbgmwvovbyjgh.supabase.co`, tên file khác `index-DI_-S15e.js`, không chứa `sb_secret_`/`service_role`
  - Nếu cần ép build: `git commit --allow-empty` rồi push (chỉ hiệu lực khi repo đã nối với project Vercel)

## Bước tiếp theo
1. Sửa bản Vercel Production (xem "Đang dở"), rồi kiểm tra lại bundle
2. **Đăng nhập thử bằng giao diện** trên `localhost` (`npm run dev`, `/login`) bằng tài khoản admin: kiểm tra thấy cây 51 người, menu "Quản lý thành viên" + "Cài đặt", thanh trên ghi "Quản trị viên"
3. **Đổi mật khẩu admin ngay** ở `/me` (mật khẩu hiện tại yếu, bản Vercel công khai) và **gắn tài khoản admin với một người trong cây** ở `/settings?tab=accounts` để hiện thẻ "Đó là bạn :)"
4. Supabase → Authentication → URL Configuration: Site URL = `https://family-tree-blue-three.vercel.app`; Redirect URLs thêm `<domain>/reset-password` và `http://localhost:5173/reset-password`
5. Authentication → Sign In / Providers → Email: quyết định bật/tắt "Confirm email"; mật khẩu tối thiểu 8 (khớp `MIN_PASSWORD` trong `features/auth/schemas.ts`)
6. Đăng ký tài khoản thứ hai qua giao diện → kiểm tra màn hình "Chờ duyệt" → admin duyệt ở Cài đặt → Tài khoản
7. Xem `/demo/settings` và `/demo/me` trên trình duyệt, cả màn hình điện thoại; thử trên dữ liệu 51 người: 3 chế độ xem cây, thu gọn nhánh, tìm kiếm, kéo thả ở `/members`, tải bản sao lưu
8. Khi bắt đầu nhập dòng họ thật: xóa dữ liệu mẫu (xóa `members` sẽ kéo theo xóa `marriages`)

## Còn lại (chưa làm)
- [ ] Supabase Auth → SMTP riêng (email mặc định giới hạn rất thấp và có thể chỉ gửi được tới địa chỉ trong team project) để email đặt lại mật khẩu chạy thật
- [ ] Khôi phục dữ liệu từ file sao lưu JSON (hiện chỉ có tải xuống)
- [ ] Cân nhắc lưu dữ liệu mẫu thành `supabase/seed.sql` (config đã bật `db.seed` trỏ `./seed.sql`) để dựng lại môi trường dev; chưa làm
- [ ] `supabase link` cho thư mục `supabase/` (cần `npx supabase login`; chỉ cần khi muốn push migration bằng CLI)
- [ ] Viết lại `README.md` (đang là mẫu của Vite, hiện ra trên trang GitHub)
- [ ] Thêm `.gitattributes` để hết cảnh báo LF → CRLF

## Vấn đề tồn đọng
- **Mật khẩu admin yếu** trong khi quyền admin sửa được toàn bộ cây và bản Vercel (khi chạy) công khai → đổi ngay (bước 3)
- DB thật đang chứa **dữ liệu mẫu hư cấu**; nếu quên xóa sẽ lẫn với dữ liệu thật
- Vụ "đã đăng ký nhưng DB trống" (trước khi tạo admin bằng SQL) chưa lý giải được: `auth.users` của `family-tree` lúc đó là 0 dòng; có thể đã đăng ký ở project `idea-vault` (ref `uwwrhodedmpjwspykkto`) hoặc `npm run dev` chưa nạp lại `.env.local`. Nếu đã có tài khoản ở `idea-vault` thì đó là dữ liệu của project khác, không liên quan
- Connector Vercel bị 403 với scope `tienits-projects` dù đã duyệt `authorize_team_access` hai lần → deploy/biến môi trường phải làm tay trên vercel.com; Claude không xem được trạng thái deployment. Cuối phiên các MCP (Supabase, Vercel, GitHub) báo ngắt kết nối: phiên sau kiểm tra lại trước khi dùng
- Luồng đăng ký người dùng thường, duyệt tài khoản, quản lý thành viên trên giao diện, email đặt lại mật khẩu chưa được thử end-to-end trên Supabase thật
- Không có nút "Mời người dùng" như design: tạo tài khoản cho người khác cần service_role key → cần Edge Function nếu muốn làm
- Gói JS chính `index-*.js` ~720 kB (> 500 kB), build có cảnh báo: cân nhắc tách thêm chunk
- Repo GitHub là **public**: không commit `.env.local`, mật khẩu, email cá nhân hay secret (hiện `.gitignore` chặn `.env*` trừ `.env.example`)
