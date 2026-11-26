import { z } from 'zod'
import type { AppSettings } from '../../types/db'

/** Các chế độ xem cây; khớp check constraint `default_view` của bảng app_settings. */
export const VIEW_MODES = ['vertical', 'mindmap', 'lineage'] as const
export type DefaultView = (typeof VIEW_MODES)[number]

export const settingsSchema = z.object({
  family_name: z
    .string()
    .trim()
    .min(2, { error: 'Hãy nhập tên dòng họ' })
    .max(100, { error: 'Tên dòng họ quá dài' }),
  default_view: z.enum(VIEW_MODES, { error: 'Hãy chọn một kiểu hiển thị' }),
  auto_collapse: z.boolean(),
  show_death_dates: z.boolean(),
})

export type SettingsValues = z.infer<typeof settingsSchema>

/** Cài đặt hiển thị chuẩn (khớp giá trị default trong migration). Nút "Khôi phục chuẩn" KHÔNG đổi tên dòng họ. */
export const DEFAULT_DISPLAY: Omit<SettingsValues, 'family_name'> = {
  default_view: 'vertical',
  auto_collapse: false,
  show_death_dates: true,
}

/** Dòng app_settings trong database → giá trị form (chế độ xem lạ thì về mặc định). */
export function settingsToForm(s: AppSettings): SettingsValues {
  const view = (VIEW_MODES as readonly string[]).includes(s.default_view) ? (s.default_view as DefaultView) : DEFAULT_DISPLAY.default_view
  return {
    family_name: s.family_name,
    default_view: view,
    auto_collapse: s.auto_collapse,
    show_death_dates: s.show_death_dates,
  }
}
