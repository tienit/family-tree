import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { useAuth } from '../../auth/context'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/Toast'
import { dbErrorMessage } from '../../lib/dbErrors'
import type { Member, Profile } from '../../types/db'
import { authErrorMessage } from '../auth/authErrors'
import { FormError } from '../auth/formParts'
import { MIN_PASSWORD, newPasswordSchema, type NewPasswordValues } from '../auth/schemas'
import { Avatar } from '../tree/Avatar'
import { AvatarProvider } from '../tree/AvatarProvider'
import { birthOrderLabel, birthText, genderLabel, spouseLabel } from '../tree/format'
import { buildFamilyGraph } from '../tree/model'
import { useFamilyData, type FamilyData } from '../tree/useFamilyData'
import { useProfileMutations } from './api'
import { describePosition, type SelfPosition } from './position'

const nameSchema = z.object({
  fullName: z.string().trim().min(2, { error: 'Hãy nhập họ và tên đầy đủ' }).max(100, { error: 'Họ tên quá dài' }),
})
type NameValues = z.infer<typeof nameSchema>

/** Trang /me: thông tin tài khoản, đổi tên hiển thị / mật khẩu, và vị trí của mình trong cây. */
export default function MyProfilePage() {
  const { profile } = useAuth()
  const family = useFamilyData()
  if (!profile) return null
  return <ProfileWorkspace profile={profile} data={family.data ?? null} treeLoading={family.isPending} treeError={!!family.error} onRetry={() => void family.refetch()} />
}

type WorkspaceProps = {
  profile: Profile
  data: FamilyData | null
  treeLoading?: boolean
  treeError?: boolean
  onRetry?: () => void
}

export function ProfileWorkspace({ profile, data, treeLoading, treeError, onRetry }: WorkspaceProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-container/20 text-primary">
          <Icon name="person" className="text-[24px]" />
        </div>
        <div>
          <h1 className="font-headline-sm text-headline-sm text-on-surface">Hồ sơ của tôi</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Thông tin tài khoản và vị trí của bạn trong gia phả.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <AccountCard profile={profile} />
          <PasswordCard />
        </div>
        <div className="lg:col-span-7">
          {treeLoading ? (
            <div className="h-64 animate-pulse rounded-xl bg-surface-container" role="status" aria-label="Đang tải" />
          ) : treeError || !data ? (
            <div className="rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-sm">
              <p className="font-title-md text-title-md">Không tải được dữ liệu cây</p>
              <Button className="mt-4" icon="refresh" onClick={onRetry}>
                Thử lại
              </Button>
            </div>
          ) : (
            <AvatarProvider members={data.members}>
              <PositionCard data={data} memberId={profile.member_id} />
            </AvatarProvider>
          )}
        </div>
      </div>
    </div>
  )
}

function AccountCard({ profile }: { profile: Profile }) {
  const toast = useToast()
  const { rename } = useProfileMutations()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<NameValues>({ resolver: zodResolver(nameSchema), defaultValues: { fullName: profile.full_name } })

  const onSubmit = handleSubmit(async ({ fullName }) => {
    try {
      await rename.mutateAsync({ userId: profile.id, fullName })
      reset({ fullName })
      toast('Đã đổi tên hiển thị')
    } catch (e) {
      toast(dbErrorMessage(e), 'error')
    }
  })

  return (
    <section className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
      <div className="flex items-center gap-3">
        <Avatar member={{ full_name: profile.full_name, gender: 'male' }} size={48} className="!bg-primary-fixed !text-on-primary-fixed-variant" />
        <div className="min-w-0">
          <p className="truncate font-title-md text-title-md text-on-surface">{profile.full_name}</p>
          <p className="truncate font-body-sm text-body-sm text-on-surface-variant">{profile.email}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone={profile.role === 'admin' ? 'admin' : 'success'}>{profile.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</Badge>
        <Badge tone="neutral">Tham gia {new Date(profile.created_at).toLocaleDateString('vi-VN')}</Badge>
      </div>
      <form onSubmit={onSubmit} noValidate className="mt-5 flex flex-col gap-3">
        <TextField label="Tên hiển thị" icon="badge" autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Tên này hiện ở thanh trên cùng. Muốn đổi email hoặc vai trò, hãy nhờ quản trị viên.
        </p>
        <Button type="submit" icon="check" disabled={!isDirty || isSubmitting} className="self-start">
          {isSubmitting ? 'Đang lưu...' : 'Lưu tên'}
        </Button>
      </form>
    </section>
  )
}

function PasswordCard() {
  const toast = useToast()
  const { changePassword } = useProfileMutations()
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema) })

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError(null)
    try {
      await changePassword.mutateAsync(password)
      reset()
      toast('Đã đổi mật khẩu')
    } catch (e) {
      setServerError(authErrorMessage(e))
    }
  })

  return (
    <section className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
      <h2 className="flex items-center gap-2 font-title-md text-title-md text-on-surface">
        <Icon name="lock" className="text-[22px] text-primary" />
        Đổi mật khẩu
      </h2>
      <form onSubmit={onSubmit} noValidate className="mt-4 flex flex-col gap-3">
        <FormError message={serverError} />
        <TextField
          label="Mật khẩu mới"
          type="password"
          autoComplete="new-password"
          placeholder={`Ít nhất ${MIN_PASSWORD} ký tự`}
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <Button type="submit" icon="key" disabled={isSubmitting} className="self-start">
          {isSubmitting ? 'Đang lưu...' : 'Đổi mật khẩu'}
        </Button>
      </form>
    </section>
  )
}

function PositionCard({ data, memberId }: { data: FamilyData; memberId: number | null }) {
  const graph = buildFamilyGraph(data.members, data.marriages)
  const pos = describePosition(graph, memberId)

  if (!pos) {
    return (
      <section className="flex flex-col items-center rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-sm">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Icon name="link_off" className="text-[28px]" />
        </div>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Tài khoản chưa gắn với người trong cây</h2>
        <p className="mt-2 max-w-md font-body-md text-body-md text-on-surface-variant">
          {memberId != null
            ? 'Người được gắn với tài khoản của bạn không còn trong cây (có thể đã bị xóa).'
            : 'Quản trị viên chưa cho biết bạn là ai trong gia phả.'}{' '}
          Hãy nhờ quản trị viên dòng họ gắn tài khoản của bạn với đúng người trong cây, rồi bạn sẽ thấy vị trí của mình ở đây.
        </p>
      </section>
    )
  }
  return <PositionDetails pos={pos} />
}

function PositionDetails({ pos }: { pos: SelfPosition }) {
  const { member: m } = pos
  const wifeCount = pos.spouses.filter((s) => s.member.gender === 'female').length
  const facts: Array<[string, string | null]> = [
    ['Giới tính', genderLabel(m.gender)],
    ['Ngày sinh', birthText(m)],
    ['Vai vế', birthOrderLabel(m)],
    ['Nghề nghiệp', m.occupation],
  ]

  return (
    <section className="flex flex-col gap-5 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Avatar member={m} size={64} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">{m.full_name}</h2>
              <Badge tone="danger">Đó là bạn :)</Badge>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Đời {pos.generation} • {pos.siblings.length ? `${pos.siblings.length} anh chị em` : 'không có anh chị em trong cây'} • {pos.descendantCount} hậu duệ
            </p>
          </div>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-3.5 py-2 font-label-md text-label-md text-on-primary shadow-sm hover:bg-primary"
        >
          <Icon name="account_tree" className="text-[16px]" />
          Xem trên cây
        </Link>
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {facts
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt className="font-label-md text-label-md text-on-surface-variant">{k}</dt>
              <dd className="font-body-md text-body-md text-on-surface">{v}</dd>
            </div>
          ))}
      </dl>

      {pos.lineage.length > 0 && (
        <Block icon="timeline" title="Dòng tổ tiên (từ cụ tổ xuống)">
          <ol className="flex flex-wrap items-center gap-1.5 font-body-md text-body-md text-on-surface">
            {[...pos.lineage, m].map((p, i, arr) => (
              <li key={p.id} className="flex items-center gap-1.5">
                <span className={p.id === m.id ? 'font-title-sm text-title-sm text-primary' : ''}>
                  <span className="text-on-surface-variant">Đ{(i === arr.length - 1 ? pos.generation : p.generation)} </span>
                  {p.full_name}
                </span>
                {i < arr.length - 1 && <Icon name="chevron_right" className="text-[16px] text-outline" />}
              </li>
            ))}
          </ol>
        </Block>
      )}

      <PeopleBlock icon="family_restroom" title="Cha mẹ" people={[pos.father, pos.mother].filter((p): p is Member => !!p)} />
      <PeopleBlock icon="diversity_1" title="Anh chị em" people={pos.siblings} />
      <PeopleBlock
        icon="favorite"
        title="Vợ / Chồng"
        people={pos.spouses.map((s) => s.member)}
        labels={pos.spouses.map((s) => spouseLabel(s.member, s.marriage, wifeCount))}
      />
      <PeopleBlock icon="child_care" title={`Con (${pos.children.length})`} people={pos.children} labels={pos.children.map((c) => birthOrderLabel(c) ?? '')} />
    </section>
  )
}

function Block({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-1.5 font-title-sm text-title-sm text-on-surface">
        <Icon name={icon} className="text-[18px] text-primary" />
        {title}
      </h3>
      {children}
    </div>
  )
}

function PeopleBlock({ icon, title, people, labels }: { icon: string; title: string; people: Member[]; labels?: string[] }) {
  if (!people.length) return null
  return (
    <Block icon={icon} title={title}>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {people.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 rounded-lg bg-surface-container-low px-3 py-2">
            <Avatar member={p} size={32} />
            <span className="min-w-0">
              <span className="block truncate font-title-sm text-title-sm text-on-surface">{p.full_name}</span>
              {labels?.[i] && <span className="block truncate font-body-sm text-body-sm text-on-surface-variant">{labels[i]}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Block>
  )
}
