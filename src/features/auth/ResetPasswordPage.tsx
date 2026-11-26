import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../auth/context'
import { CenteredCard, Splash } from '../../components/layout/CenteredCard'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/Toast'
import { supabase } from '../../lib/supabase'
import { authErrorMessage } from './authErrors'
import { FormError, SubmitButton } from './formParts'
import { MIN_PASSWORD, newPasswordSchema, type NewPasswordValues } from './schemas'

/**
 * Trang /reset-password: mở từ link trong email "đặt lại mật khẩu" (admin gửi ở trang Cài đặt).
 * Supabase đọc mã trong link và tạo phiên đăng nhập tạm, nên ở đây chỉ cần gọi updateUser.
 */
export default function ResetPasswordPage() {
  const { session, sessionLoading } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema) })

  if (sessionLoading) return <Splash />

  // Link sai, đã dùng hoặc hết hạn → Supabase không tạo được phiên.
  if (!session) {
    return (
      <CenteredCard>
        <div className="flex flex-col items-center gap-3 rounded-xl bg-surface-container-lowest p-gutter text-center shadow-xl">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-error-container text-error">
            <Icon name="link_off" className="text-[28px]" />
          </div>
          <h1 className="font-headline-sm text-headline-sm text-on-surface">Link không còn hiệu lực</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Link đặt lại mật khẩu đã được dùng hoặc đã hết hạn. Hãy nhờ quản trị viên dòng họ gửi lại email.
          </p>
          <Link to="/login" className="mt-2 font-title-sm text-title-sm text-primary hover:underline">
            Về trang đăng nhập
          </Link>
        </div>
      </CenteredCard>
    )
  }

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError(null)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setServerError(authErrorMessage(error))
      return
    }
    toast('Đã đổi mật khẩu')
    navigate('/', { replace: true })
  })

  return (
    <CenteredCard>
      <div className="rounded-xl bg-surface-container-lowest p-gutter shadow-xl">
        <div className="mb-space-lg flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-fixed text-primary">
            <Icon name="lock_reset" className="text-[24px]" />
          </div>
          <div className="min-w-0">
            <h1 className="font-headline-sm text-headline-sm text-on-surface">Đặt mật khẩu mới</h1>
            <p className="truncate font-body-sm text-body-sm text-on-surface-variant">{session.user.email}</p>
          </div>
        </div>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-space-md">
          <FormError message={serverError} />
          <TextField
            label="Mật khẩu mới"
            icon="lock"
            type="password"
            autoComplete="new-password"
            placeholder={`Ít nhất ${MIN_PASSWORD} ký tự`}
            error={errors.password?.message}
            {...register('password')}
          />
          <TextField
            label="Nhập lại mật khẩu mới"
            icon="lock"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <SubmitButton
            busy={isSubmitting}
            icon="check"
            label="Lưu mật khẩu mới"
            busyLabel="Đang lưu..."
            color="bg-primary-container text-on-primary hover:bg-primary"
          />
        </form>
      </div>
    </CenteredCard>
  )
}
