type IconProps = {
  name: string
  filled?: boolean
  className?: string
}

/** Icon Google Material Symbols. Tên icon tra ở https://fonts.google.com/icons */
export function Icon({ name, filled, className = '' }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${filled ? 'filled' : ''} ${className}`}
    >
      {name}
    </span>
  )
}
