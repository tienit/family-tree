import { Navigate, Outlet, useLocation } from 'react-router'
import { Splash } from '../components/layout/CenteredCard'
import { AccountStatusPage } from './AccountStatusPage'
import { useAuth } from './context'

/**
 * Bọc các trang cần đăng nhập.
 * Chưa đăng nhập → chuyển về /login (nhớ trang đang mở để quay lại sau khi đăng nhập).
 * Đăng nhập rồi nhưng chưa được duyệt / bị khóa → hiện màn hình trạng thái.
 * Lưu ý: đây chỉ là chặn giao diện; dữ liệu thật được RLS trong database bảo vệ.
 */
export function RequireAuth() {
  const { session, sessionLoading, profile, profileLoading, profileError } = useAuth()
  const location = useLocation()

  if (sessionLoading || profileLoading) return <Splash />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />
  if (profileError || !profile) return <AccountStatusPage variant="error" />
  if (profile.status === 'pending') return <AccountStatusPage variant="pending" />
  if (profile.status === 'locked') return <AccountStatusPage variant="locked" />
  return <Outlet />
}
