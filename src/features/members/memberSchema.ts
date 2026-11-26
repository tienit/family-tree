// Kiểm tra form thành viên. Quy tắc khớp với ràng buộc trong database (migration init_schema),
// để báo lỗi ngay dưới ô nhập thay vì đợi database từ chối.
import { z } from 'zod'
import type { Member } from '../../types/db'
import type { MemberInput } from './api'

/** Ô số có thể để trống: '' → null, '12' → 12. */
const optInt = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .refine((s) => s === '' || /^\d+$/.test(s), { error: `${label} phải là số` })
    .transform((s) => (s === '' ? null : Number(s)))
    .pipe(
      z
        .number()
        .int()
        .min(min, { error: `${label} từ ${min} đến ${max}` })
        .max(max, { error: `${label} từ ${min} đến ${max}` })
        .nullable(),
    )

const optText = z
  .string()
  .trim()
  .transform((s) => (s === '' ? null : s))

const optId = z.string().transform((s) => (s === '' ? null : Number(s)))

const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate()

type PartialDate = { y: number | null; m: number | null; d: number | null }

function checkPartialDate(ctx: z.RefinementCtx, date: PartialDate, prefix: 'birth' | 'death', label: string) {
  if (date.m != null && date.y == null) ctx.addIssue({ code: 'custom', path: [`${prefix}_year`], message: `Có tháng ${label} thì cần năm` })
  if (date.d != null && date.m == null) ctx.addIssue({ code: 'custom', path: [`${prefix}_month`], message: `Có ngày ${label} thì cần tháng` })
  if (date.y != null && date.m != null && date.d != null && date.d > daysInMonth(date.y, date.m))
    ctx.addIssue({ code: 'custom', path: [`${prefix}_day`], message: `Tháng ${date.m}/${date.y} không có ngày ${date.d}` })
}

const key = (p: PartialDate, fillEnd: boolean) =>
  [p.y!, p.m ?? (fillEnd ? 12 : 1), p.d ?? (fillEnd ? 31 : 1)] as const

const CURRENT_YEAR = new Date().getFullYear()

export const memberSchema = z
  .object({
    full_name: z.string().trim().min(1, { error: 'Hãy nhập họ và tên' }).max(200, { error: 'Họ tên quá dài' }),
    nickname: optText,
    gender: z.enum(['male', 'female'], { error: 'Hãy chọn giới tính' }),
    birth_day: optInt(1, 31, 'Ngày'),
    birth_month: optInt(1, 12, 'Tháng'),
    birth_year: optInt(1, CURRENT_YEAR, 'Năm'),
    is_deceased: z.boolean(),
    death_day: optInt(1, 31, 'Ngày'),
    death_month: optInt(1, 12, 'Tháng'),
    death_year: optInt(1, CURRENT_YEAR, 'Năm'),
    gio_lunar_day: optInt(1, 30, 'Ngày giỗ'),
    gio_lunar_month: optInt(1, 12, 'Tháng giỗ'),
    gio_lunar_leap: z.boolean(),
    generation: optInt(1, 200, 'Đời'),
    birth_order: optInt(1, 50, 'Thứ tự sinh'),
    father_id: optId,
    mother_id: optId,
    occupation: optText,
    burial_place: optText,
    bio: optText,
  })
  .superRefine((v, ctx) => {
    const birth = { y: v.birth_year, m: v.birth_month, d: v.birth_day }
    checkPartialDate(ctx, birth, 'birth', 'sinh')
    if (!v.is_deceased) return
    const death = { y: v.death_year, m: v.death_month, d: v.death_day }
    checkPartialDate(ctx, death, 'death', 'mất')
    if (birth.y != null && death.y != null) {
      const [a, b] = [key(death, true), key(birth, false)]
      if (a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2]))))
        ctx.addIssue({ code: 'custom', path: ['death_year'], message: 'Ngày mất không được trước ngày sinh' })
    }
    if ((v.gio_lunar_day == null) !== (v.gio_lunar_month == null))
      ctx.addIssue({ code: 'custom', path: ['gio_lunar_day'], message: 'Ngày giỗ cần có cả ngày và tháng' })
  })

export type MemberFormInput = z.input<typeof memberSchema>
export type MemberFormOutput = z.output<typeof memberSchema>

/** Giá trị form khi thêm mới / sửa (mọi ô dạng chuỗi). */
export function toFormValues(m?: Partial<Member>): MemberFormInput {
  const s = (n: number | null | undefined) => (n == null ? '' : String(n))
  return {
    full_name: m?.full_name ?? '',
    nickname: m?.nickname ?? '',
    gender: (m?.gender as 'male' | 'female') ?? 'male',
    birth_day: s(m?.birth_day),
    birth_month: s(m?.birth_month),
    birth_year: s(m?.birth_year),
    is_deceased: m?.is_deceased ?? false,
    death_day: s(m?.death_day),
    death_month: s(m?.death_month),
    death_year: s(m?.death_year),
    gio_lunar_day: s(m?.gio_lunar_day),
    gio_lunar_month: s(m?.gio_lunar_month),
    gio_lunar_leap: m?.gio_lunar_leap ?? false,
    generation: s(m?.generation ?? 1),
    birth_order: s(m?.birth_order),
    father_id: s(m?.father_id),
    mother_id: s(m?.mother_id),
    occupation: m?.occupation ?? '',
    burial_place: m?.burial_place ?? '',
    bio: m?.bio ?? '',
  }
}

/** Kết quả form → dữ liệu ghi vào bảng members. Người còn sống: xóa ngày mất/giỗ. */
export function toMemberInput(v: MemberFormOutput): MemberInput {
  const dead = v.is_deceased
  return {
    full_name: v.full_name,
    nickname: v.nickname,
    gender: v.gender,
    birth_year: v.birth_year,
    birth_month: v.birth_month,
    birth_day: v.birth_day,
    is_deceased: dead,
    death_year: dead ? v.death_year : null,
    death_month: dead ? v.death_month : null,
    death_day: dead ? v.death_day : null,
    gio_lunar_day: dead ? v.gio_lunar_day : null,
    gio_lunar_month: dead ? v.gio_lunar_month : null,
    gio_lunar_leap: dead ? v.gio_lunar_leap : false,
    // Có cha/mẹ thì database tự tính Đời; chỉ gửi Đời khi là người gốc.
    ...(v.father_id == null && v.mother_id == null ? { generation: v.generation ?? 1 } : {}),
    birth_order: v.birth_order,
    father_id: v.father_id,
    mother_id: v.mother_id,
    occupation: v.occupation,
    burial_place: v.burial_place,
    bio: v.bio,
  }
}
