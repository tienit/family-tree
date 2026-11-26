import { useEffect, type ReactNode } from 'react'
import { Icon } from './Icon'

type DrawerProps = {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  icon?: string
  children: ReactNode
  footer?: ReactNode
}

/** Khung trượt từ phải sang, dùng cho form thêm/sửa thành viên. */
export function Drawer({ open, onClose, title, subtitle, icon, children, footer }: DrawerProps) {
  // Nhấn Esc để đóng
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-inverse-surface/40 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-xl flex-col overflow-hidden bg-surface-container-lowest shadow-2xl transition-transform duration-300 ease-in-out ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <header className="flex items-center justify-between bg-surface-container-low p-space-lg">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20 text-primary">
                <Icon name={icon} className="text-[22px]" />
              </div>
            )}
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">{title}</h3>
              {subtitle && (
                <p className="font-body-sm text-body-sm text-on-surface-variant">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container-high"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </header>
        <div className="flex-1 space-y-6 overflow-y-auto p-space-lg">{children}</div>
        {footer && (
          <footer className="flex justify-end gap-3 border-t border-surface-container p-space-md">
            {footer}
          </footer>
        )}
      </aside>
    </>
  )
}
