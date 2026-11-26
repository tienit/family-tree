import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, type Location } from 'react-router'
import { useAuth } from '../../auth/context'
import { CenteredCard } from '../../components/layout/CenteredCard'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { supabase } from '../../lib/supabase'
import { authErrorMessage } from './authErrors'
import { MIN_PASSWORD, signInSchema, signUpSchema, type SignInValues, type SignUpValues } from './schemas'

type Tab = 'signin' | 'signup'

export default function AuthPage() {
  const { session, sessionLoading } = useAuth()
  const location = useLocation()
  const [tab, setTab] = useState<Tab>('signin')

  // Đã đăng nhập → quay lại trang định mở (RequireAuth sẽ lo trường hợp chờ duyệt).
  if (!sessionLoading && session) {
    const from = (location.state as { from?: Location } | null)?.from
    return <Navigate to={from ? `${from.pathname}${from.search}` : '/'} replace />
  }

  return (
    <CenteredCard>
      <div className="w-full overflow-hidden rounded-xl bg-surface-container-lowest shadow-xl">
        <HeroBanner />
        <div className="p-gutter">
          <div className="flex rounded-full bg-surface-container-high p-1" role="tablist" aria-label="Đăng nhập hoặc đăng ký">
            <TabButton active={tab === 'signin'} onClick={() => setTab('signin')} activeClass="text-primary">
              Đăng nhập
            </TabButton>
            <TabButton active={tab === 'signup'} onClick={() => setTab('signup')} activeClass="text-secondary">
              Đăng ký mới
            </TabButton>
          </div>
          <div className="mt-space-lg" role="tabpanel">
            {tab === 'signin' ? <SignInForm /> : <SignUpForm />}
          </div>
        </div>
      </div>
    </CenteredCard>
  )
}

function HeroBanner() {
  return (
    <div className="relative w-full overflow-hidden bg-gradient-to-br from-primary via-surface-tint to-on-primary-container p-gutter text-on-primary">
      <div className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 rounded-full bg-primary-container/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-secondary-fixed/15 blur-xl" />
      <div className="relative z-10 flex flex-col gap-space-sm">
        <span className="inline-flex w-fit items-center gap-space-xs rounded-full bg-white/15 px-space-md py-1 font-label-md text-label-md text-white backdrop-blur-md">
          <Icon name="forest" className="text-[16px] text-primary-fixed" />
          Gia Quy &amp; Cội Nguồn
        </span>
        <div className="pt-1">
          <h1 className="font-headline-md text-headline-md text-white">Lưu giữ cội nguồn gia tộc</h1>
          <p className="mt-1 font-body-sm text-body-sm text-surface-container-high/90">
            "Cây có gốc mới nở cành xanh ngọn, nước có nguồn mới biển rộng sông sâu." Kết nối thế hệ, truyền trao phúc trạch.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 pt-2 font-label-md text-label-md text-white">
          <span className="flex items-center gap-1.5">
            <Icon name="groups" className="text-[18px] text-primary-fixed" />
            Chỉ người trong họ được xem
          </span>
          <span className="text-white/40">•</span>
          <span className="flex items-center gap-1.5">
            <Icon name="verified_user" className="text-[18px] text-primary-fixed" />
            Bảo mật gia đình
          </span>
        </div>
      </div>
    </div>
  )
}

function TabButton({
  active,
  onClick,
  activeClass,
  children,
}: {
  active: boolean
  onClick: () => void
  activeClass: string
  children: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex-1 rounded-full py-2 text-center font-title-sm text-title-sm transition-all duration-200 ${
        active ? `bg-surface-container-lowest shadow-sm ${activeClass}` : 'text-on-surface-variant hover:text-on-surface'
      }`}
    >
      {children}
    </button>
  )
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-error-container p-space-sm text-on-error-container">
      <Icon name="error" className="mt-0.5 text-[20px]" />
      <span className="font-body-md text-body-md">{message}</span>
    </div>
  )
}

function SubmitButton({ busy, icon, label, busyLabel, color }: { busy: boolean; icon: string; label: string; busyLabel: string; color: string }) {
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

function SignInForm() {
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({ resolver: zodResolver(signInSchema) })

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setServerError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    // Thành công: AuthProvider nhận sự kiện SIGNED_IN, trang tự chuyển đi.
    if (error) setServerError(authErrorMessage(error))
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-space-md">
      <FormError message={serverError} />
      <TextField
        label="Email"
        icon="mail"
        type="email"
        autoComplete="email"
        placeholder="nguyenvana@gmail.com"
        error={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label="Mật khẩu"
        icon="lock"
        type="password"
        autoComplete="current-password"
        placeholder="••••••••"
        error={errors.password?.message}
        {...register('password')}
      />
      <p className="font-body-sm text-body-sm text-on-surface-variant">
        Quên mật khẩu? Hãy liên hệ quản trị viên dòng họ để được đặt lại.
      </p>
      <SubmitButton
        busy={isSubmitting}
        icon="arrow_forward"
        label="Đăng nhập ngay"
        busyLabel="Đang đăng nhập..."
        color="bg-primary-container text-on-primary hover:bg-primary"
      />
    </form>
  )
}

function SignUpForm() {
  const [serverError, setServerError] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({ resolver: zodResolver(signUpSchema) })

  const onSubmit = handleSubmit(async ({ fullName, email, password }) => {
    setServerError(null)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // full_name được trigger handle_new_user chép vào profiles (chỉ để hiển thị).
      options: { data: { full_name: fullName } },
    })
    if (error) {
      setServerError(authErrorMessage(error))
      return
    }
    // Nếu Supabase còn bật "Confirm email" thì chưa có phiên đăng nhập: báo người dùng mở hộp thư.
    if (!data.session) setCheckEmail(email)
    // Có phiên: AuthProvider tự chuyển sang màn hình "Chờ duyệt".
  })

  if (checkEmail) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <Icon name="mark_email_unread" className="text-[40px] text-secondary" />
        <p className="font-title-md text-title-md text-on-surface">Kiểm tra hộp thư của bạn</p>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Đã gửi link xác nhận tới <strong>{checkEmail}</strong>. Bấm link trong email rồi quay lại đăng nhập.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-space-md">
      <FormError message={serverError} />
      <TextField
        label="Họ và tên đầy đủ"
        icon="person"
        autoComplete="name"
        placeholder="Nguyễn Văn An"
        error={errors.fullName?.message}
        {...register('fullName')}
      />
      <TextField
        label="Địa chỉ Email"
        icon="alternate_email"
        type="email"
        autoComplete="email"
        placeholder="an.nguyen@gmail.com"
        error={errors.email?.message}
        {...register('email')}
      />
      <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
        <TextField
          label="Mật khẩu"
          type="password"
          autoComplete="new-password"
          placeholder={`Ít nhất ${MIN_PASSWORD} ký tự`}
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Nhập lại mật khẩu"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
      </div>
      <div className="flex items-start gap-2 rounded-lg bg-secondary-fixed/40 p-space-sm">
        <Icon name="shield" className="mt-0.5 shrink-0 text-[20px] text-secondary" />
        <div className="flex flex-col">
          <span className="font-title-sm text-title-sm text-on-secondary-fixed">Lưu ý phân quyền</span>
          <span className="font-body-sm text-[12px] leading-relaxed text-on-secondary-fixed-variant">
            Tài khoản mới mặc định là <strong>Thành viên</strong> và cần <strong>quản trị viên dòng họ duyệt</strong> trước khi xem được cây gia phả.
          </span>
        </div>
      </div>
      <SubmitButton
        busy={isSubmitting}
        icon="how_to_reg"
        label="Đăng ký tài khoản"
        busyLabel="Đang tạo tài khoản..."
        color="bg-secondary text-on-secondary hover:bg-secondary/90"
      />
    </form>
  )
}
