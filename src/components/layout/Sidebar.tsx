import { NavLink } from 'react-router'
import { Icon } from '../ui/Icon'
import type { NavItem } from './navItems'

type SidebarProps = {
  items: NavItem[]
  onLogout?: () => void
}

function TreeLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2L6.5 9.5H10L5 16H9.5V21H14.5V16H19L14 9.5H17.5L12 2Z" />
    </svg>
  )
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center justify-center rounded-lg p-2.5 transition ${
    isActive ? 'bg-white/25 text-white shadow-sm' : 'text-white/75 hover:bg-white/10 hover:text-white'
  }`

/**
 * Thanh menu xanh lá.
 * Màn hình >= 768px: thanh dọc 64px bên trái.
 * Điện thoại: thanh ngang dưới đáy màn hình (theo DESIGN.md).
 */
export function Sidebar({ items, onLogout }: SidebarProps) {
  return (
    <>
      {/* Desktop / tablet */}
      <aside className="fixed bottom-0 left-0 top-0 z-30 hidden w-16 flex-col items-center bg-primary-container py-4 shadow-md md:flex">
        <NavLink to="/" title="Cây Gia Phả" className="mb-6 rounded-lg p-2 text-white hover:opacity-90">
          <TreeLogo className="h-8 w-8" />
        </NavLink>
        <nav aria-label="Menu chính" className="flex w-full flex-col items-center space-y-4 px-2">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} title={item.label} className={linkClass}>
              <Icon name={item.icon} className="text-[22px]" />
              <span className="sr-only">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        {onLogout && (
          <div className="mt-auto w-full px-2">
            <button
              type="button"
              title="Đăng xuất"
              onClick={onLogout}
              className="flex w-full items-center justify-center rounded-lg p-2.5 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <Icon name="logout" className="text-[22px]" />
              <span className="sr-only">Đăng xuất</span>
            </button>
          </div>
        )}
      </aside>

      {/* Điện thoại */}
      <nav
        aria-label="Menu chính"
        className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around bg-primary-container px-2 shadow-[0_-2px_8px_rgba(0,0,0,0.08)] md:hidden"
      >
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
            <Icon name={item.icon} className="text-[22px]" />
            <span className="sr-only">{item.label}</span>
          </NavLink>
        ))}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center rounded-lg p-2.5 text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <Icon name="logout" className="text-[22px]" />
            <span className="sr-only">Đăng xuất</span>
          </button>
        )}
      </nav>
    </>
  )
}
