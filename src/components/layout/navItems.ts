export type NavItem = {
  to: string
  label: string
  icon: string
  /** Chỉ admin thấy mục này */
  adminOnly?: boolean
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Cây gia phả', icon: 'account_tree' },
  { to: '/members', label: 'Quản lý thành viên', icon: 'groups', adminOnly: true },
  { to: '/me', label: 'Hồ sơ của tôi', icon: 'person' },
  { to: '/settings', label: 'Cài đặt', icon: 'settings', adminOnly: true },
]
