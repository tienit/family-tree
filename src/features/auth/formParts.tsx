import { Icon } from '../../components/ui/Icon'

/** Khung báo lỗi từ máy chủ ở đầu form đăng nhập / đăng ký / đặt mật khẩu. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-error-container p-space-sm text-on-error-container">
      <Icon name="error" className="mt-0.5 text-[20px]" />
      <span className="font-body-md text-body-md">{message}</span>
    </div>
  )
}

/** Nút gửi form to, rộng hết khung. */
export function SubmitButton({ busy, icon, label, busyLabel, color }: { busy: boolean; icon: string; label: string; busyLabel: string; color: string }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className={`mt-2 flex w-full items-center justify-center gap-space-xs rounded-full px-space-md py-3 font-title-md text-title-md shadow-md transition-all duration-200 hover:shadow-lg active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 ${color}`}
    >
      {busy ? busyLabel : label}
      {!busy && <Icon name={icon} className="text-[20px]" />}
    </button>
  )
}
