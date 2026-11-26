import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { Profile } from '../types/db'
import { AuthContext, type AuthState } from './context'

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data as Profile | null
}

/** Theo dõi trạng thái đăng nhập và tải hồ sơ (vai trò, trạng thái duyệt) của người dùng. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)

  useEffect(() => {
    // Callback này KHÔNG được async/await gọi Supabase bên trong (dễ treo); chỉ cập nhật state.
    // Sự kiện đầu tiên luôn là INITIAL_SESSION (phiên đã lưu trong trình duyệt, nếu có).
    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession)
      setSessionLoading(false)
      if (event === 'SIGNED_OUT') {
        // Xóa dữ liệu của tài khoản cũ để người đăng nhập sau không thấy.
        queryClient.clear()
      }
      // Link "đặt lại mật khẩu" lỡ mở trang khác (vd /reset-password chưa có trong Redirect URLs của Supabase,
      // Supabase quay về Site URL): chuyển sang trang đặt mật khẩu. Phiên đã lưu trong trình duyệt nên tải lại vẫn còn.
      if (event === 'PASSWORD_RECOVERY' && window.location.pathname !== '/reset-password') {
        window.location.replace('/reset-password')
      }
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  const userId = session?.user.id
  const profileQuery = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => fetchProfile(userId!),
    enabled: !!userId,
  })

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const value = useMemo<AuthState>(() => {
    const profile = profileQuery.data ?? null
    return {
      session,
      sessionLoading,
      profile,
      profileLoading: !!userId && profileQuery.isPending,
      profileError: profileQuery.error,
      isAdmin: profile?.role === 'admin' && profile.status === 'active',
      refreshProfile: profileQuery.refetch,
      signOut,
    }
  }, [session, sessionLoading, userId, profileQuery.data, profileQuery.isPending, profileQuery.error, profileQuery.refetch, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
