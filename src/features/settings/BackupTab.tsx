import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { useToast } from '../../components/ui/Toast'
import { dbErrorMessage } from '../../lib/dbErrors'
import type { FamilyData } from '../tree/useFamilyData'
import { backupFileName, buildBackup } from './backup'
import { SectionTitle } from './DisplaySettingsTab'

type Props = {
  data: FamilyData
  /** Tải lại dữ liệu mới nhất trước khi xuất. Không truyền (trang demo) thì dùng dữ liệu đang có. */
  refresh?: () => Promise<FamilyData>
}

function downloadJson(value: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Tab "Sao lưu": tải toàn bộ cây về máy dưới dạng file JSON. */
export function BackupTab({ data, refresh }: Props) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const exportBackup = async () => {
    setBusy(true)
    try {
      const fresh = refresh ? await refresh() : data
      const now = new Date()
      downloadJson(buildBackup(fresh, now), backupFileName(fresh.settings.family_name, now))
      toast(`Đã tải bản sao lưu (${fresh.members.length} thành viên)`)
    } catch (e) {
      toast(dbErrorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <section className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-3">
        <SectionTitle icon="download" title="Tải bản sao lưu (JSON)" note="Một file chứa toàn bộ dữ liệu cây, mở được bằng mọi trình soạn thảo văn bản." />
        <div className="grid grid-cols-2 gap-3">
          <Stat icon="groups" value={data.members.length} label="thành viên" />
          <Stat icon="favorite" value={data.marriages.length} label="quan hệ vợ chồng" />
        </div>
        <ul className="flex flex-col gap-1.5 font-body-sm text-body-sm text-on-surface-variant">
          <Li icon="check">Thông tin thành viên: tên, ngày sinh/mất, ngày giỗ âm lịch, tiểu sử…</Li>
          <Li icon="check">Quan hệ cha mẹ – con và vợ chồng</Li>
          <Li icon="check">Cài đặt hiển thị của dòng họ</Li>
          <Li icon="info">Ảnh đại diện không nằm trong file (chỉ lưu đường dẫn ảnh)</Li>
          <Li icon="info">Không gồm danh sách tài khoản đăng nhập</Li>
        </ul>
        <Button icon="file_download" onClick={exportBackup} disabled={busy} className="self-start">
          {busy ? 'Đang chuẩn bị...' : 'Tải bản sao lưu hiện tại'}
        </Button>
      </section>

      <section className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-2">
        <SectionTitle icon="tips_and_updates" title="Lời khuyên" />
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Nên tải bản sao lưu sau mỗi đợt nhập liệu lớn và định kỳ (ví dụ mỗi tháng), cất ở ít nhất hai nơi như Google Drive và USB.
        </p>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Tên file có sẵn ngày tải, nên giữ nhiều bản theo thời gian để quay lại được khi lỡ sửa nhầm.
        </p>
      </section>
    </div>
  )
}

function Stat({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-surface-container-low p-3">
      <Icon name={icon} className="text-[22px] text-primary" />
      <div>
        <p className="font-headline-sm text-headline-sm text-on-surface">{value}</p>
        <p className="font-body-sm text-body-sm text-on-surface-variant">{label}</p>
      </div>
    </div>
  )
}

function Li({ icon, children }: { icon: string; children: string }) {
  return (
    <li className="flex items-start gap-2">
      <Icon name={icon} className={`mt-0.5 text-[16px] ${icon === 'check' ? 'text-primary' : 'text-outline'}`} />
      <span>{children}</span>
    </li>
  )
}
