import type { ReactNode } from 'react'

const YEAR = new Date().getFullYear()

export function TreeLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2L6.5 9.5H10L5 16H9.5V21H14.5V16H19L14 9.5H17.5L12 2Z" />
    </svg>
  )
}

/** Bố cục giữa màn hình có logo "Cây Gia Phả": dùng cho đăng nhập, chờ duyệt, bị khóa. */
export function CenteredCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface p-gutter">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-container text-white shadow-sm">
          <TreeLogo className="h-6 w-6" />
        </div>
        <span className="font-headline-sm text-headline-sm text-on-surface">Cây Gia Phả</span>
      </div>
      <main className="w-full max-w-md">{children}</main>
      <footer className="mt-8 text-center font-body-sm text-body-sm text-on-surface-variant">
        {footer ?? `© ${YEAR} Cây Gia Phả. Bản quyền thuộc về dòng họ.`}
      </footer>
    </div>
  )
}

/** Màn hình chờ trong lúc kiểm tra đăng nhập. */
export function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface" role="status" aria-label="Đang tải">
      <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-xl bg-primary-container text-white">
        <TreeLogo className="h-7 w-7" />
      </div>
    </div>
  )
}
