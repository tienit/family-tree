import { useId, useState, type InputHTMLAttributes, type Ref } from 'react'
import { Icon } from './Icon'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  icon?: string
  error?: string
  ref?: Ref<HTMLInputElement>
}

/** Ô nhập liệu có nhãn, icon bên trái và dòng báo lỗi (theo kiểu form Stitch). */
export function TextField({ label, icon, error, className = '', type = 'text', id, ref, ...rest }: TextFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errorId = `${inputId}-error`
  const isPassword = type === 'password'
  const [visible, setVisible] = useState(false)

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={inputId} className="font-label-md text-label-md text-on-surface">
        {label}
      </label>
      <div className="relative flex items-center">
        {icon && (
          <Icon name={icon} className="pointer-events-none absolute left-3 text-[20px] text-on-surface-variant" />
        )}
        <input
          ref={ref}
          id={inputId}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-lg border-0 bg-surface-container-low py-2.5 font-body-md text-body-md text-on-surface transition-all duration-150 placeholder:text-outline focus:bg-surface-container-lowest focus:shadow-md focus:outline-none focus:ring-2 ${
            error ? 'ring-2 ring-error focus:ring-error' : 'focus:ring-primary-container'
          } ${icon ? 'pl-10' : 'pl-3'} ${isPassword ? 'pr-10' : 'pr-3'}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-3 flex items-center text-on-surface-variant hover:text-on-surface"
          >
            <Icon name={visible ? 'visibility_off' : 'visibility'} className="text-[20px]" />
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="font-body-sm text-body-sm text-error">
          {error}
        </p>
      )}
    </div>
  )
}
