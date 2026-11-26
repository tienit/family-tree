import { useMemo, useState, type ReactNode } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Icon } from '../../components/ui/Icon'
import { useToast } from '../../components/ui/Toast'
import { dbErrorMessage } from '../../lib/dbErrors'
import type { AccountStatus, Member, Profile, Role } from '../../types/db'
import { authErrorMessage } from '../auth/authErrors'
import { initialOf } from '../tree/format'
import { useSettingsMutations, type ProfilePatch } from './api'
import {
  accountActions,
  countAccounts,
  filterAccounts,
  permissionSummary,
  sortAccounts,
  statusAfter,
  type AccountAction,
  type StatusFilter,
} from './accounts'
import { SectionTitle } from './DisplaySettingsTab'

const PAGE_SIZE = 10

const STATUS_BADGE: Record<AccountStatus, { tone: 'warning' | 'success' | 'neutral'; label: string; icon: string }> = {
  pending: { tone: 'warning', label: 'Chờ duyệt', icon: 'hourglass_top' },
  active: { tone: 'success', label: 'Đang hoạt động', icon: 'check_circle' },
  locked: { tone: 'neutral', label: 'Đã khóa', icon: 'lock' },
}

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'pending', label: 'Chờ duyệt' },
  { id: 'active', label: 'Đang hoạt động' },
  { id: 'locked', label: 'Đã khóa' },
]

const ACTION_BUTTON: Record<AccountAction, { label: string; icon: string; variant: 'primary' | 'ghost' | 'danger' }> = {
  approve: { label: 'Duyệt', icon: 'how_to_reg', variant: 'primary' },
  reject: { label: 'Từ chối', icon: 'close', variant: 'ghost' },
  lock: { label: 'Khóa', icon: 'block', variant: 'ghost' },
  unlock: { label: 'Mở khóa', icon: 'lock_open', variant: 'ghost' },
}

type Confirm = { title: string; body: ReactNode; confirmLabel: string; danger?: boolean; run: () => Promise<void> } | null

type Props = { profiles: Profile[]; members: Member[]; selfId: string | undefined }

/** Tab "Tài khoản & phân quyền": duyệt / khóa tài khoản, đổi vai trò, gắn tài khoản với người trong cây. */
export function AccountsTab({ profiles, members, selfId }: Props) {
  const toast = useToast()
  const m = useSettingsMutations()
  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)

  const counts = useMemo(() => countAccounts(profiles), [profiles])
  const filtered = useMemo(() => filterAccounts(sortAccounts(profiles), status, query), [profiles, status, query])
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  // Ô chọn "Người trong cây": theo đời rồi theo tên; người đã gắn với tài khoản khác thì không chọn được.
  const memberOptions = useMemo(
    () => [...members].sort((a, b) => a.generation - b.generation || a.full_name.localeCompare(b.full_name, 'vi')),
    [members],
  )
  const linkedTo = useMemo(() => {
    const map = new Map<number, Profile>()
    for (const p of profiles) if (p.member_id != null) map.set(p.member_id, p)
    return map
  }, [profiles])
  const memberById = useMemo(() => new Map(members.map((mb) => [mb.id, mb])), [members])

  const busy = m.updateProfile.isPending || m.sendPasswordReset.isPending

  const patchProfile = async (p: Profile, patch: ProfilePatch, success: string) => {
    try {
      await m.updateProfile.mutateAsync({ id: p.id, patch })
      toast(success)
    } catch (e) {
      toast(dbErrorMessage(e), 'error')
    }
  }

  const runConfirm = async () => {
    if (!confirm) return
    setConfirmBusy(true)
    await confirm.run()
    setConfirmBusy(false)
    setConfirm(null)
  }

  const onAction = (p: Profile, action: AccountAction) => {
    const next = statusAfter[action]
    const name = <strong>{p.full_name}</strong>
    switch (action) {
      case 'approve':
        return patchProfile(p, { status: next }, `Đã duyệt ${p.full_name}`)
      case 'unlock':
        return patchProfile(p, { status: next }, `Đã mở khóa ${p.full_name}`)
      case 'reject':
      case 'lock':
        return setConfirm({
          title: action === 'reject' ? 'Từ chối tài khoản?' : 'Khóa tài khoản?',
          body: <>{name} sẽ không vào được ứng dụng nữa. Bạn có thể mở khóa lại bất cứ lúc nào.</>,
          confirmLabel: action === 'reject' ? 'Từ chối' : 'Khóa tài khoản',
          danger: true,
          run: () => patchProfile(p, { status: next }, action === 'reject' ? `Đã từ chối ${p.full_name}` : `Đã khóa ${p.full_name}`),
        })
    }
  }

  const onRoleChange = (p: Profile, role: Role) =>
    setConfirm(
      role === 'admin'
        ? {
            title: 'Cấp quyền quản trị?',
            body: <>{p.full_name} sẽ sửa được toàn bộ cây gia phả, duyệt/khóa tài khoản và đổi cài đặt.</>,
            confirmLabel: 'Cấp quyền quản trị',
            run: () => patchProfile(p, { role }, `${p.full_name} giờ là quản trị viên`),
          }
        : {
            title: 'Bỏ quyền quản trị?',
            body: <>{p.full_name} sẽ chỉ còn xem được cây gia phả.</>,
            confirmLabel: 'Chuyển thành Thành viên',
            danger: true,
            run: () => patchProfile(p, { role }, `${p.full_name} giờ là thành viên`),
          },
    )

  const onLinkMember = (p: Profile, memberId: number | null) => {
    const who = memberId != null ? memberById.get(memberId)?.full_name : null
    void patchProfile(p, { member_id: memberId }, who ? `Đã gắn ${p.full_name} với ${who}` : `Đã bỏ gắn ${p.full_name} khỏi cây`)
  }

  const onResetPassword = (p: Profile) =>
    setConfirm({
      title: 'Gửi email đặt lại mật khẩu?',
      body: (
        <>
          Gửi link đặt mật khẩu mới tới <strong>{p.email}</strong>. Người nhận bấm link trong email rồi nhập mật khẩu mới.
        </>
      ),
      confirmLabel: 'Gửi email',
      run: async () => {
        try {
          await m.sendPasswordReset.mutateAsync(p.email!)
          toast(`Đã gửi email tới ${p.email}`)
        } catch (e) {
          toast(authErrorMessage(e), 'error')
        }
      },
    })

  const changeFilter = (id: StatusFilter) => {
    setStatus(id)
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Giải thích hai vai trò */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <RoleCard
          icon="shield_person"
          title="Quản trị viên (Admin)"
          tone="admin"
          count={counts.admin}
          desc="Toàn quyền: thêm/sửa/xóa thành viên và quan hệ, duyệt hoặc khóa tài khoản, đổi cài đặt và tải bản sao lưu."
        />
        <RoleCard
          icon="person"
          title="Thành viên (User)"
          tone="success"
          count={counts.user}
          desc="Chỉ xem cây gia phả, tra cứu thông tin, ngày giỗ và sửa tên hiển thị của mình. Không sửa được dữ liệu của dòng họ."
        />
      </div>

      <InviteHint />

      <section className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
        <SectionTitle icon="manage_accounts" title="Danh sách tài khoản" note="Duyệt người mới đăng ký, cấp vai trò và gắn tài khoản với người trong cây." />

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={status === f.id}
                onClick={() => changeFilter(f.id)}
                className={`rounded-full px-3 py-1.5 font-label-md text-label-md transition ${
                  status === f.id ? 'bg-primary-container text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {f.label} ({counts[f.id]})
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-72">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Tìm theo tên hoặc email"
              aria-label="Tìm tài khoản theo tên hoặc email"
              className="w-full rounded-full border-0 bg-surface-container-low py-2 pl-10 pr-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>
        </div>

        {/* Tiêu đề cột (chỉ màn hình rộng; điện thoại hiện dạng thẻ) */}
        <div className="mt-4 hidden gap-4 rounded-lg bg-surface-container-low px-4 py-2.5 font-label-md text-label-md text-on-surface-variant lg:grid lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.8fr)_minmax(0,1.6fr)]">
          <span>Người dùng</span>
          <span>Vai trò</span>
          <span>Trạng thái</span>
          <span>Người trong cây</span>
          <span className="text-right">Thao tác</span>
        </div>

        {rows.length === 0 ? (
          <p className="py-10 text-center font-body-md text-body-md text-on-surface-variant">Không có tài khoản nào khớp.</p>
        ) : (
          <ul className="divide-y divide-surface-container">
            {rows.map((p) => (
              <AccountRow
                key={p.id}
                profile={p}
                isSelf={p.id === selfId}
                actions={accountActions(p, selfId)}
                busy={busy}
                memberOptions={memberOptions}
                linkedTo={linkedTo}
                onAction={(a) => onAction(p, a)}
                onRoleChange={(r) => onRoleChange(p, r)}
                onLinkMember={(id) => onLinkMember(p, id)}
                onResetPassword={() => onResetPassword(p)}
              />
            ))}
          </ul>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-surface-container pt-4">
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Hiển thị {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} trên tổng {filtered.length} tài khoản
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" icon="chevron_left" disabled={current <= 1} onClick={() => setPage(current - 1)}>
                Trước
              </Button>
              <span className="font-label-md text-label-md text-on-surface">
                {current}/{pageCount}
              </span>
              <Button variant="ghost" disabled={current >= pageCount} onClick={() => setPage(current + 1)}>
                Sau
                <Icon name="chevron_right" className="text-[16px]" />
              </Button>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title ?? ''}
        confirmLabel={confirm?.confirmLabel ?? ''}
        danger={confirm?.danger}
        busy={confirmBusy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      >
        {confirm?.body}
      </ConfirmDialog>
    </div>
  )
}

type RowProps = {
  profile: Profile
  isSelf: boolean
  actions: AccountAction[]
  busy: boolean
  memberOptions: Member[]
  linkedTo: Map<number, Profile>
  onAction: (a: AccountAction) => void
  onRoleChange: (r: Role) => void
  onLinkMember: (memberId: number | null) => void
  onResetPassword: () => void
}

function AccountRow({ profile: p, isSelf, actions, busy, memberOptions, linkedTo, onAction, onRoleChange, onLinkMember, onResetPassword }: RowProps) {
  const badge = STATUS_BADGE[p.status]
  const joined = new Date(p.created_at).toLocaleDateString('vi-VN')
  const selectClass =
    'w-full appearance-none rounded-lg border-0 bg-surface-container-low py-2 pl-3 pr-8 font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary-container disabled:opacity-60'

  return (
    <li className="grid grid-cols-1 gap-3 py-4 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.8fr)_minmax(0,1.6fr)] lg:items-center lg:gap-4 lg:px-4">
      {/* Người dùng */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-title-sm text-title-sm ${
            p.role === 'admin' ? 'bg-secondary-fixed text-on-secondary-fixed-variant' : 'bg-primary-fixed text-on-primary-fixed-variant'
          }`}
          aria-hidden="true"
        >
          {initialOf(p.full_name)}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate font-title-sm text-title-sm text-on-surface">{p.full_name}</span>
            {isSelf && <Badge tone="info">Bạn</Badge>}
          </div>
          <p className="truncate font-body-sm text-body-sm text-on-surface-variant">{p.email ?? '(không có email)'}</p>
          <p className="font-body-sm text-[12px] text-outline">Đăng ký {joined}</p>
        </div>
      </div>

      {/* Vai trò */}
      <Cell label="Vai trò">
        {isSelf ? (
          <Badge tone={p.role === 'admin' ? 'admin' : 'success'}>{p.role === 'admin' ? 'Admin' : 'Thành viên'}</Badge>
        ) : (
          <div className="relative">
            <select
              aria-label={`Vai trò của ${p.full_name}`}
              value={p.role}
              disabled={busy}
              onChange={(e) => onRoleChange(e.target.value as Role)}
              className={selectClass}
            >
              <option value="admin">Admin</option>
              <option value="user">Thành viên</option>
            </select>
            <Icon name="expand_more" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" />
          </div>
        )}
      </Cell>

      {/* Trạng thái */}
      <Cell label="Trạng thái">
        <Badge tone={badge.tone} className="gap-1">
          <Icon name={badge.icon} className="text-[14px]" />
          {badge.label}
        </Badge>
        <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">{permissionSummary(p)}</p>
      </Cell>

      {/* Người trong cây */}
      <Cell label="Người trong cây">
        <div className="relative">
          <select
            aria-label={`Người trong cây ứng với ${p.full_name}`}
            value={p.member_id ?? ''}
            disabled={busy}
            onChange={(e) => onLinkMember(e.target.value ? Number(e.target.value) : null)}
            className={selectClass}
          >
            <option value="">Chưa gắn</option>
            {memberOptions.map((mb) => {
              const owner = linkedTo.get(mb.id)
              const takenByOther = !!owner && owner.id !== p.id
              return (
                <option key={mb.id} value={mb.id} disabled={takenByOther}>
                  {mb.full_name} · Đời {mb.generation}
                  {mb.birth_year ? ` · ${mb.birth_year}` : ''}
                  {takenByOther ? ` (đã gắn: ${owner.full_name})` : ''}
                </option>
              )
            })}
          </select>
          <Icon name="expand_more" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" />
        </div>
      </Cell>

      {/* Thao tác */}
      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        {actions.map((a) => {
          const b = ACTION_BUTTON[a]
          return (
            <Button key={a} variant={b.variant} icon={b.icon} disabled={busy} onClick={() => onAction(a)}>
              {b.label}
            </Button>
          )
        })}
        {!isSelf && p.email && p.status !== 'locked' && (
          <button
            type="button"
            disabled={busy}
            onClick={onResetPassword}
            title="Gửi email đặt lại mật khẩu"
            aria-label={`Gửi email đặt lại mật khẩu cho ${p.full_name}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface disabled:opacity-50"
          >
            <Icon name="key" className="text-[18px]" />
          </button>
        )}
        {isSelf && <span className="font-body-sm text-[12px] text-outline">Không tự đổi quyền của mình</span>}
      </div>
    </li>
  )
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <span className="mb-1 block font-label-sm text-label-sm text-on-surface-variant lg:hidden">{label}</span>
      {children}
    </div>
  )
}

function RoleCard({ icon, title, desc, count, tone }: { icon: string; title: string; desc: string; count: number; tone: 'admin' | 'success' }) {
  const color = tone === 'admin' ? 'bg-secondary-fixed text-secondary' : 'bg-primary-fixed text-primary'
  return (
    <div className="flex gap-4 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon name={icon} className="text-[24px]" />
      </div>
      <div>
        <h3 className="font-title-md text-title-md text-on-surface">{title}</h3>
        <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{desc}</p>
        <p className="mt-2 font-label-md text-label-md text-on-surface">
          {count} tài khoản đang hoạt động
        </p>
      </div>
    </div>
  )
}

/** Thay cho nút "Mời người dùng" của design: tự tạo tài khoản cho người khác cần khóa bí mật phía server. */
function InviteHint() {
  const toast = useToast()
  const link = `${window.location.origin}/login`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast('Đã chép link đăng ký')
    } catch {
      toast('Không chép được, hãy chép tay link ở trên', 'error')
    }
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-secondary-fixed/40 p-space-md sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Icon name="person_add" className="mt-0.5 text-[22px] text-secondary" />
        <div>
          <p className="font-title-sm text-title-sm text-on-secondary-fixed">Mời người thân tham gia</p>
          <p className="font-body-sm text-body-sm text-on-secondary-fixed-variant">
            Gửi link <span className="break-all font-label-md">{link}</span> để họ tự đăng ký (tab Đăng ký mới), sau đó duyệt ở danh sách bên dưới.
          </p>
        </div>
      </div>
      <Button variant="create" icon="content_copy" onClick={copy} className="shrink-0">
        Chép link đăng ký
      </Button>
    </div>
  )
}
