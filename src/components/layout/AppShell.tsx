import { Outlet } from 'react-router'
import { navItems } from './navItems'
import { Sidebar } from './Sidebar'
import { TopHeader } from './TopHeader'

/**
 * Khung chung của mọi trang sau khi đăng nhập: menu + thanh trên + nội dung.
 * Bước 4 (đăng nhập) sẽ truyền tên người dùng, lọc menu admin và nút đăng xuất.
 */
export function AppShell() {
  return (
    <div className="min-h-screen">
      <Sidebar items={navItems} />
      <TopHeader />
      <main className="flex min-h-screen flex-col px-4 pb-20 pt-20 md:pb-margin md:pl-[calc(4rem+theme(spacing.margin))] md:pr-margin md:pt-[calc(4rem+theme(spacing.margin))]">
        <Outlet />
      </main>
    </div>
  )
}
