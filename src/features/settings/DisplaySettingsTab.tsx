import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/Toast'
import { Toggle } from '../../components/ui/Toggle'
import { dbErrorMessage } from '../../lib/dbErrors'
import type { AppSettings } from '../../types/db'
import { useSettingsMutations } from './api'
import { DEFAULT_DISPLAY, settingsSchema, settingsToForm, type DefaultView, type SettingsValues } from './settingsSchema'

const VIEW_CARDS: { value: DefaultView; icon: string; title: string; tag: string; subtitle: string; desc: string }[] = [
  {
    value: 'vertical',
    icon: 'account_tree',
    title: 'Từ trên xuống dưới',
    tag: 'Mặc định',
    subtitle: 'Phân cấp truyền thống',
    desc: 'Cụ tổ ở trên cùng, con cháu xếp dần xuống theo từng đời. Dễ đọc, đúng tôn ti trên dưới.',
  },
  {
    value: 'mindmap',
    icon: 'hub',
    title: 'Từ trái sang phải',
    tag: 'Linh hoạt',
    subtitle: 'Mindmap mở rộng ngang',
    desc: 'Các đời trải theo chiều ngang, hợp màn hình rộng và dòng họ có nhiều đời.',
  },
  {
    value: 'lineage',
    icon: 'lan',
    title: 'Huyết thống',
    tag: 'Rút gọn',
    subtitle: 'Trực hệ',
    desc: 'Chỉ hiện tổ tiên và con cháu trực hệ của người đang chọn, ẩn các nhánh ngang.',
  },
]

/** Tab "Hiển thị cây": tên dòng họ, chế độ xem mặc định và các công tắc hiển thị (bảng app_settings). */
export function DisplaySettingsTab({ settings }: { settings: AppSettings }) {
  const toast = useToast()
  const { saveSettings } = useSettingsMutations()
  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SettingsValues>({ resolver: zodResolver(settingsSchema), defaultValues: settingsToForm(settings) })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveSettings.mutateAsync(values)
      reset(values) // giá trị vừa lưu thành mốc "chưa thay đổi" mới
      toast('Đã lưu cài đặt hiển thị')
    } catch (e) {
      toast(dbErrorMessage(e), 'error')
    }
  })

  // Đưa phần hiển thị về chuẩn (chưa lưu); giữ nguyên tên dòng họ.
  const restoreDefaults = () => reset({ ...DEFAULT_DISPLAY, family_name: getValues('family_name') }, { keepDefaultValues: true })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body-md text-body-md text-on-surface-variant">
          Áp dụng cho mọi người khi mở trang cây gia phả. Mỗi người vẫn tự đổi chế độ xem ngay trên cây được.
        </p>
        <div className="flex items-center gap-2">
          <Button variant="ghost" icon="restart_alt" onClick={restoreDefaults} disabled={isSubmitting}>
            Khôi phục chuẩn
          </Button>
          <Button type="submit" icon="check" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
          </Button>
        </div>
      </div>

      <section className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
        <SectionTitle icon="badge" title="Thông tin dòng họ" />
        <TextField
          className="mt-4 max-w-lg"
          label="Tên dòng họ"
          icon="family_history"
          placeholder="Dòng họ Nguyễn Đình – Thanh Hóa"
          error={errors.family_name?.message}
          {...register('family_name')}
        />
        <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Hiện ở đầu trang cây gia phả.</p>
      </section>

      <section className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
        <SectionTitle icon="view_quilt" title="Kiểu hiển thị cây mặc định" note="Cách sắp xếp cha mẹ – con cháu khi mở trang cây." />
        <div role="radiogroup" aria-label="Kiểu hiển thị cây mặc định" className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {VIEW_CARDS.map((c) => (
            <label
              key={c.value}
              className="relative flex cursor-pointer flex-col gap-2 rounded-xl bg-surface-container-low p-4 transition hover:bg-surface-container has-[:checked]:shadow-md has-[:checked]:ring-2 has-[:checked]:ring-primary-container has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
            >
              <input type="radio" value={c.value} className="peer sr-only" {...register('default_view')} />
              <Icon
                name="check_circle"
                filled
                className="absolute right-3 top-3 text-[22px] text-primary-container opacity-0 transition peer-checked:opacity-100"
              />
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-container/15 text-primary">
                <Icon name={c.icon} className="text-[24px]" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-title-md text-title-md text-on-surface">{c.title}</span>
                <Badge tone="info">{c.tag}</Badge>
              </div>
              <span className="font-label-md text-label-md text-primary">{c.subtitle}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">{c.desc}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
        <SectionTitle icon="tune" title="Tùy chọn hiển thị" />
        <div className="mt-2 divide-y divide-surface-container">
          <Controller
            control={control}
            name="auto_collapse"
            render={({ field }) => (
              <Toggle
                checked={field.value}
                onChange={field.onChange}
                label="Tự động thu gọn nhánh xa"
                description="Khi mở cây chỉ hiện 3 đời đầu, bấm vào nhánh để xem tiếp. Giúp trang tải nhanh hơn trên điện thoại."
              />
            )}
          />
          <Controller
            control={control}
            name="show_death_dates"
            render={({ field }) => (
              <Toggle
                checked={field.value}
                onChange={field.onChange}
                label="Hiện thông tin ngày mất"
                description="Hiện năm mất trên thẻ thành viên đã khuất (ngày giỗ âm lịch vẫn xem được trong bảng chi tiết)."
              />
            )}
          />
        </div>
      </section>
    </form>
  )
}

export function SectionTitle({ icon, title, note }: { icon: string; title: string; note?: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon name={icon} className="mt-0.5 text-[22px] text-primary" />
      <div>
        <h2 className="font-title-md text-title-md text-on-surface">{title}</h2>
        {note && <p className="font-body-sm text-body-sm text-on-surface-variant">{note}</p>}
      </div>
    </div>
  )
}
