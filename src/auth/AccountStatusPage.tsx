import { useState } from 'react'
import { CenteredCard } from '../components/layout/CenteredCard'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'
import { useAuth } from './context'

type Variant = 'pending' | 'locked' | 'error'

const content: Record<Variant, { icon: string; iconClass: string; title: string; body: string }> = {
  pending: {
    icon: 'hourglass_top',
    iconClass: 'bg-amber/20 text-[#7a5000]',
    title: 'Đang chờ quản trị viên duyệt',
    body: 'Tài khoản của bạn đã được tạo. Quản trị viên dòng họ sẽ đối chiếu và duyệt trước khi bạn xem được cây gia phả. Hãy báo cho quản trị viên biết bạn đã đăng ký.',
  },
  locked: {
    icon: 'lock',
    iconClass: 'bg-error-container text-on-error-container',
    title: 'Tài khoản đã bị khóa',
    body: 'Tài khoản này đang bị khóa. Nếu bạn nghĩ đây là nhầm lẫn, hãy liên hệ quản trị viên dòng họ.',
  },
  error: {
    icon: 'cloud_off',
    iconClass: 'bg-error-container text-on-error-container',
    title: 'Không tải được thông tin tài khoản',
    body: 'Có lỗi khi kết nối máy chủ. Kiểm tra mạng rồi bấm "Kiểm tra lại".',
  },
}

/** Màn hình cho tài khoản chưa được vào app: chờ duyệt, bị khóa hoặc lỗi tải hồ sơ. */
export function AccountStatusPage({ variant }: { variant: Variant }) {
  const { session, refreshProfile, signOut } = useAuth()
  const [checking, setChecking] = useState(false)
  const c = content[variant]

  const recheck = async () => {
    setChecking(true)
    await refreshProfile()
    setChecking(false)
  }

  return (
    <CenteredCard>
      <section className="rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-xl">
        <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${c.iconClass}`}>
          <Icon name={c.icon} className="text-[28px]" />
        </div>
        <h1 className="font-headline-sm text-headline-sm text-on-surface">{c.title}</h1>
        <p className="mt-2 font-body-md text-body-md text-on-surface-variant">{c.body}</p>
        {session?.user.email && (
          <p className="mt-4 font-label-md text-label-md text-on-surface">Đăng nhập với: {session.user.email}</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {variant !== 'locked' && (
            <Button icon="refresh" onClick={recheck} disabled={checking}>
              {checking ? 'Đang kiểm tra...' : 'Kiểm tra lại'}
            </Button>
          )}
          <Button variant="ghost" icon="logout" onClick={signOut}>
            Đăng xuất
          </Button>
        </div>
      </section>
    </CenteredCard>
  )
}
