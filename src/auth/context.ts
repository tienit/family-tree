import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { Profile } from '../types/db'

export type AuthState = {
  /** Phiên đăng nhập Supabase (null = chưa đăng nhập) */
  session: Session | null
  /** Đang kiểm tra phiên đăng nhập lúc mở app */
  sessionLoading: boolean
  /** Hồ sơ tài khoản trong bảng profiles (vai trò, trạng thái duyệt) */
  profile: Profile | null
  profileLoading: boolean
  profileError: Error | null
  isAdmin: boolean
  refreshProfile: () => Promise<unknown>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

/** Lấy thông tin đăng nhập ở bất kỳ component nào nằm trong <AuthProvider>. */
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải dùng bên trong <AuthProvider>')
  return ctx
}
