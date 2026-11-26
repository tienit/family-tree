// Tài khoản mẫu (giả) cho unit test và trang /demo/settings khi chạy local. Không ghi vào database.
import type { AccountStatus, Profile, Role } from '../../types/db'

function p(id: string, full_name: string, email: string, role: Role, status: AccountStatus, created_at: string, member_id: number | null = null): Profile {
  return { id, full_name, email, role, status, member_id, created_at, updated_at: created_at }
}

export const DEMO_SELF_ID = 'demo-admin'

export const demoProfiles: Profile[] = [
  p(DEMO_SELF_ID, 'Nguyễn Văn Khải', 'khai.nguyen@example.com', 'admin', 'active', '2026-01-01T08:00:00Z', 5),
  p('demo-thao', 'Nguyễn Văn Thạo', 'thao@example.com', 'admin', 'active', '2026-01-05T08:00:00Z'),
  p('demo-hoa', 'Nguyễn Mai Hoa', 'maihoa@example.com', 'user', 'pending', '2026-03-02T08:00:00Z'),
  p('demo-duc', 'Nguyễn Hoàng Đức', 'duc@example.com', 'user', 'active', '2026-02-10T08:00:00Z', 3),
  p('demo-lan', 'Trần Thị Lan', 'lan@example.com', 'user', 'pending', '2026-03-05T08:00:00Z'),
  p('demo-quang', 'Lê Quang Khải', 'quang@example.com', 'user', 'locked', '2026-02-01T08:00:00Z'),
]
