import type { Tables } from './database'

// Kiểu dữ liệu dùng trong app (đặt tên ngắn gọn hơn kiểu sinh tự động).
export type Role = 'admin' | 'user'
export type AccountStatus = 'pending' | 'active' | 'locked'

export type Profile = Omit<Tables<'profiles'>, 'role' | 'status'> & {
  role: Role
  status: AccountStatus
}

export type Member = Tables<'members'>
export type Marriage = Tables<'marriages'>
export type AppSettings = Tables<'app_settings'>
