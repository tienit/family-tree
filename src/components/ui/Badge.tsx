import type { ReactNode } from 'react'

const tones = {
  neutral: 'bg-surface-container-high text-on-surface-variant',
  success: 'bg-primary-fixed text-on-primary-fixed-variant',
  warning: 'bg-amber/20 text-[#7a5000]',
  danger: 'bg-self text-white',
  info: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  admin: 'bg-secondary-fixed text-on-secondary-fixed-variant',
} as const

type BadgeProps = {
  tone?: keyof typeof tones
  children: ReactNode
  className?: string
}

/** Nhãn nhỏ: "Đã mất", "Đó là bạn :)", "Chờ duyệt", "Admin"... */
export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 font-label-sm text-label-sm ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
