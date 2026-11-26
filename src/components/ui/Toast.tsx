import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

type ToastKind = 'success' | 'error'
type ToastState = { message: string; kind: ToastKind } | null

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {})

/** Bọc quanh app để mọi trang gọi được useToast(). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback((message: string, kind: ToastKind = 'success') => {
    window.clearTimeout(timer.current)
    setToast({ message, kind })
    timer.current = window.setTimeout(() => setToast(null), 3000)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-20 right-6 z-[60] flex items-center gap-3 rounded-xl bg-inverse-surface px-4 py-3 text-inverse-on-surface shadow-lg transition-all duration-300 md:bottom-6 ${toast ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-24 opacity-0'}`}
      >
        <Icon
          name={toast?.kind === 'error' ? 'error' : 'check_circle'}
          className={toast?.kind === 'error' ? 'text-error-container' : 'text-primary-fixed'}
        />
        <span className="font-body-md text-body-md">{toast?.message}</span>
      </div>
    </ToastContext.Provider>
  )
}

/** const toast = useToast(); toast('Đã lưu') hoặc toast('Lỗi...', 'error') */
// oxlint-disable-next-line react/only-export-components -- hook đi kèm Provider, để chung file cho dễ tìm
export const useToast = () => useContext(ToastContext)
