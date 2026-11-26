import { useId, type ReactNode, type Ref, type SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  error?: string
  hint?: string
  children: ReactNode
  ref?: Ref<HTMLSelectElement>
}

/** Ô chọn có nhãn + dòng lỗi, cùng kiểu với TextField. */
export function SelectField({ label, error, hint, className = '', id, ref, children, ...rest }: SelectFieldProps) {
  const autoId = useId()
  const selectId = id ?? autoId
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={selectId} className="font-label-md text-label-md text-on-surface">
        {label}
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={!!error}
          className={`w-full appearance-none rounded-lg border-0 bg-surface-container-low py-2.5 pl-3 pr-9 font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 ${
            error ? 'ring-2 ring-error' : 'focus:ring-primary-container'
          }`}
          {...rest}
        >
          {children}
        </select>
        <Icon name="expand_more" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant" />
      </div>
      {hint && !error && <p className="font-body-sm text-body-sm text-on-surface-variant">{hint}</p>}
      {error && (
        <p role="alert" className="font-body-sm text-body-sm text-error">
          {error}
        </p>
      )}
    </div>
  )
}
