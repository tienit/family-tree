import { Outlet } from 'react-router'
import { ComingSoon } from '../components/layout/ComingSoon'
import { useAuth } from './context'

/** Bọc các trang chỉ admin được vào (đặt bên trong RequireAuth). */
export function RequireAdmin() {
  const { isAdmin } = useAuth()
  if (!isAdmin) {
    return (
      <ComingSoon
        icon="shield_person"
        title="Chỉ dành cho quản trị viên"
        note="Bạn không có quyền vào trang này. Nếu cần chỉnh sửa thông tin trong cây, hãy liên hệ quản trị viên dòng họ."
      />
    )
  }
  return <Outlet />
}
