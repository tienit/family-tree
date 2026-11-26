import { Outlet } from 'react-router'
import { useAuth } from '../../auth/context'
import { navItems } from './navItems'
import { Sidebar } from './Sidebar'
import { TopHeader } from './TopHeader'

/** Khung chung của mọi trang sau khi đăng nhập: menu + thanh trên + nội dung. */
export function AppShell() {
  const { profile, isAdmin, signOut } = useAuth()
  const items = navItems.filter((item) => !item.adminOnly || isAdmin)

  return (
    <div className="min-h-screen">
      <Sidebar items={items} onLogout={signOut} />
      <TopHeader userName={profile?.full_name} isAdmin={isAdmin} />
      <main className="flex min-h-screen flex-col px-4 pb-20 pt-20 md:pb-margin md:pl-[calc(4rem+theme(spacing.margin))] md:pr-margin md:pt-[calc(4rem+theme(spacing.margin))]">
        <Outlet />
      </main>
    </div>
  )
}
