import type { ButtonHTMLAttributes } from 'react'
import { Icon } from './Icon'

// Màu theo ý nghĩa trong DESIGN.md: tím = tạo mới, xanh dương = sửa, đen = chia sẻ, xanh lá = chính.
const variants = {
  primary: 'bg-primary-container text-on-primary hover:bg-primary',
  create: 'bg-secondary text-on-secondary hover:opacity-90',
  edit: 'bg-tertiary-container text-on-primary hover:bg-tertiary',
  share: 'bg-ex text-white hover:opacity-90',
  danger: 'bg-error text-on-error hover:opacity-90',
  ghost: 'bg-surface-container-low text-on-surface hover:bg-surface-container',
} as const

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
  icon?: string
}

/** Nút dạng viên thuốc (pill) dùng chung toàn app. */
export function Button({
  variant = 'primary',
  icon,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 font-label-md text-label-md shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} className="text-[16px]" />}
      {children}
    </button>
  )
}
