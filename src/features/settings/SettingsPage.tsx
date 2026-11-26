import { useSearchParams } from 'react-router'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import type { Profile } from '../../types/db'
import { useFamilyData, type FamilyData } from '../tree/useFamilyData'
import { AccountsTab } from './AccountsTab'
import { useProfiles } from './api'
import { BackupTab } from './BackupTab'
import { DisplaySettingsTab } from './DisplaySettingsTab'

type TabId = 'display' | 'accounts' | 'backup'

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'display', label: 'Hiển thị cây', icon: 'account_tree' },
  { id: 'accounts', label: 'Tài khoản & phân quyền', icon: 'admin_panel_settings' },
  { id: 'backup', label: 'Sao lưu dữ liệu', icon: 'cloud_download' },
]

/** Trang /settings (chỉ admin): cài đặt hiển thị cây, tài khoản & phân quyền, sao lưu. */
export default function SettingsPage() {
  const { profile } = useAuth()
  const family = useFamilyData()
  const profiles = useProfiles()

  if (family.isPending || profiles.isPending)
    return <div className="h-[70vh] animate-pulse rounded-xl bg-surface-container" role="status" aria-label="Đang tải" />
  if (family.error || profiles.error)
    return (
      <div className="rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-card">
        <p className="font-title-md text-title-md">Không tải được cài đặt</p>
        <Button
          className="mt-4"
          icon="refresh"
          onClick={() => {
            void family.refetch()
            void profiles.refetch()
          }}
        >
          Thử lại
        </Button>
      </div>
    )

  const refresh = async () => {
    const r = await family.refetch()
    if (r.error) throw r.error
    return r.data!
  }

  return <SettingsWorkspace data={family.data} profiles={profiles.data} selfId={profile?.id} refresh={refresh} />
}

type WorkspaceProps = {
  data: FamilyData
  profiles: Profile[]
  selfId: string | undefined
  refresh?: () => Promise<FamilyData>
}

export function SettingsWorkspace({ data, profiles, selfId, refresh }: WorkspaceProps) {
  const [params, setParams] = useSearchParams()
  const requested = params.get('tab')
  const tab: TabId = TABS.some((t) => t.id === requested) ? (requested as TabId) : 'display'
  const pending = profiles.filter((p) => p.status === 'pending').length

  const selectTab = (id: TabId) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (id === 'display') next.delete('tab')
        else next.set('tab', id)
        return next
      },
      { replace: true },
    )

  return (
    <div className="flex flex-col gap-6">
      {/* Thanh tiêu đề */}
      <div className="flex items-center gap-3 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-container/20 text-primary">
          <Icon name="settings" className="text-[24px]" />
        </div>
        <div>
          <h1 className="font-headline-sm text-headline-sm text-on-surface">Cài đặt & phân quyền</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Cách hiển thị cây mặc định, duyệt và phân quyền tài khoản, sao lưu dữ liệu dòng họ.
          </p>
        </div>
      </div>

      <div role="tablist" aria-label="Các mục cài đặt" className="flex gap-2 overflow-x-auto rounded-full bg-surface-container-high p-1">
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${t.id}`}
              onClick={() => selectTab(t.id)}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 font-title-sm text-title-sm transition ${
                active ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icon name={t.icon} className="text-[20px]" />
              {t.label}
              {t.id === 'accounts' && pending > 0 && (
                <span className="rounded-full bg-amber px-2 py-0.5 font-label-sm text-label-sm text-white" aria-label={`${pending} tài khoản chờ duyệt`}>
                  {pending}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Giữ cả 3 tab trong trang (chỉ ẩn) để không mất phần đang sửa dở khi chuyển tab. */}
      <div id="panel-display" role="tabpanel" aria-labelledby="tab-display" hidden={tab !== 'display'}>
        <DisplaySettingsTab settings={data.settings} />
      </div>
      <div id="panel-accounts" role="tabpanel" aria-labelledby="tab-accounts" hidden={tab !== 'accounts'}>
        <AccountsTab profiles={profiles} members={data.members} selfId={selfId} />
      </div>
      <div id="panel-backup" role="tabpanel" aria-labelledby="tab-backup" hidden={tab !== 'backup'}>
        <BackupTab data={data} refresh={refresh} />
      </div>
    </div>
  )
}
