import type { ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { useFamilyData } from '../tree/useFamilyData'
import { FamilyTreeView } from './FamilyTreeView'

export default function DashboardPage() {
  const { profile, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { data, isPending, error, refetch } = useFamilyData()

  if (isPending) return <DashboardSkeleton />

  if (error) {
    return (
      <EmptyCard icon="cloud_off" title="Không tải được cây gia phả" body="Có lỗi khi kết nối máy chủ. Kiểm tra mạng rồi thử lại.">
        <Button icon="refresh" onClick={() => refetch()}>
          Thử lại
        </Button>
      </EmptyCard>
    )
  }

  if (!data.members.length) {
    return isAdmin ? (
      <EmptyCard icon="park" title="Cây gia phả đang trống" body="Hãy bắt đầu bằng người cao nhất mà dòng họ còn ghi nhận (cụ tổ), rồi thêm dần con cháu.">
        <Button variant="create" icon="person_add" onClick={() => navigate('/members')}>
          Thêm người đầu tiên
        </Button>
      </EmptyCard>
    ) : (
      <EmptyCard icon="park" title="Cây gia phả đang trống" body="Quản trị viên dòng họ chưa nhập dữ liệu. Hãy quay lại sau nhé." />
    )
  }

  return (
    <FamilyTreeView
      data={data}
      selfMemberId={profile?.member_id ?? null}
      isAdmin={isAdmin}
      searchQuery={params.get('q') ?? ''}
      onClearSearch={() => navigate('/')}
      onAddMember={() => navigate('/members')}
      onEditMember={(id) => navigate(`/members?edit=${id}`)}
    />
  )
}

function EmptyCard({ icon, title, body, children }: { icon: string; title: string; body: string; children?: ReactNode }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-card">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-primary">
        <Icon name={icon} className="text-[28px]" />
      </div>
      <h1 className="font-headline-md text-headline-md text-on-surface">{title}</h1>
      <p className="mt-2 max-w-md font-body-md text-body-md text-on-surface-variant">{body}</p>
      {children && <div className="mt-6">{children}</div>}
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" role="status" aria-label="Đang tải cây gia phả">
      <div className="flex gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 min-w-[180px] flex-1 rounded-xl bg-surface-container" />
        ))}
      </div>
      <div className="h-14 rounded-xl bg-surface-container" />
      <div className="h-[60vh] rounded-2xl bg-surface-container" />
    </div>
  )
}
