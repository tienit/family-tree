// Hàm thuần cho bảng tài khoản: sắp xếp, lọc, thao tác được phép. Có test trong accounts.test.ts.
import type { AccountStatus, Profile } from '../../types/db'
import { normalizeVi } from '../tree/model'

export type StatusFilter = 'all' | AccountStatus
export type AccountAction = 'approve' | 'reject' | 'lock' | 'unlock'

const STATUS_ORDER: Record<AccountStatus, number> = { pending: 0, active: 1, locked: 2 }

/** Chờ duyệt lên đầu (người đăng ký mới nhất trước), rồi đang hoạt động, rồi đã khóa; cùng nhóm thì theo tên. */
export function sortAccounts(list: Profile[]): Profile[] {
  return [...list].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      (a.status === 'pending' ? b.created_at.localeCompare(a.created_at) : 0) ||
      a.full_name.localeCompare(b.full_name, 'vi'),
  )
}

/** Lọc theo trạng thái và tìm theo tên/email, không phân biệt dấu. */
export function filterAccounts(list: Profile[], status: StatusFilter, query: string): Profile[] {
  const q = normalizeVi(query)
  return list.filter(
    (p) => (status === 'all' || p.status === status) && (!q || normalizeVi(`${p.full_name} ${p.email ?? ''}`).includes(q)),
  )
}

export function countAccounts(list: Profile[]) {
  const counts = { all: list.length, pending: 0, active: 0, locked: 0, admin: 0, user: 0 }
  for (const p of list) {
    counts[p.status]++
    // Chỉ đếm vai trò của tài khoản đang hoạt động (đúng với quyền thực tế).
    if (p.status === 'active') counts[p.role]++
  }
  return counts
}

/** Thao tác đổi trạng thái được phép. Không cho tự thao tác trên tài khoản của chính mình (tránh tự khóa). */
export function accountActions(p: Profile, selfId: string | undefined): AccountAction[] {
  if (p.id === selfId) return []
  switch (p.status) {
    case 'pending':
      return ['approve', 'reject']
    case 'active':
      return ['lock']
    case 'locked':
      return ['unlock']
  }
}

export const statusAfter: Record<AccountAction, AccountStatus> = {
  approve: 'active',
  reject: 'locked',
  lock: 'locked',
  unlock: 'active',
}

/** Một câu tóm tắt quyền thực tế của tài khoản. */
export function permissionSummary(p: Profile): string {
  if (p.status === 'pending') return 'Chưa xem được cây, đang chờ duyệt'
  if (p.status === 'locked') return 'Không vào được ứng dụng'
  return p.role === 'admin' ? 'Toàn quyền: sửa cây, duyệt tài khoản, cài đặt' : 'Xem cây gia phả, sửa tên hiển thị của mình'
}
