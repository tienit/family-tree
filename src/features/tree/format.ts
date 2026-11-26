import type { Marriage, Member } from '../../types/db'

const pad = (n: number) => String(n).padStart(2, '0')

/** Ngày có thể thiếu: 15/07/1920, 07/1920, 1920 hoặc null. */
export function formatPartialDate(year: number | null, month: number | null, day: number | null): string | null {
  if (year == null) return null
  if (month == null) return String(year)
  if (day == null) return `${pad(month)}/${year}`
  return `${pad(day)}/${pad(month)}/${year}`
}

export const birthText = (m: Member) => formatPartialDate(m.birth_year, m.birth_month, m.birth_day)
export const deathText = (m: Member) => formatPartialDate(m.death_year, m.death_month, m.death_day)

/** Năm sinh – năm mất để hiện trên thẻ: "1920 – 1985", "1990", "? – 1985". */
export function lifeSpan(m: Member, showDeath: boolean): string | null {
  const b = m.birth_year != null ? String(m.birth_year) : null
  if (!m.is_deceased || !showDeath) return b
  const d = m.death_year != null ? String(m.death_year) : '?'
  return `${b ?? '?'} – ${d}`
}

/** "Giỗ 15/7 âm lịch" (+ " nhuận"). */
export function gioText(m: Member): string | null {
  if (m.gio_lunar_day == null || m.gio_lunar_month == null) return null
  return `${m.gio_lunar_day}/${m.gio_lunar_month}${m.gio_lunar_leap ? ' nhuận' : ''} âm lịch`
}

const ORDINAL = ['', 'cả', 'hai', 'ba', 'tư', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười']

/** Cách gọi người phối ngẫu: Vợ / Chính thất / Vợ hai / Vợ cũ / Chồng / Chồng cũ. */
export function spouseLabel(spouse: Member, marriage: Marriage, wifeCount: number): string {
  const isWife = spouse.gender === 'female'
  if (marriage.status === 'divorced') return isWife ? 'Vợ cũ' : 'Chồng cũ'
  if (!isWife) return 'Chồng'
  if (wifeCount <= 1) return 'Vợ'
  if (marriage.spouse_order === 1) return 'Chính thất'
  return `Vợ ${ORDINAL[marriage.spouse_order] ?? marriage.spouse_order}`
}

/** Vai vế theo thứ tự sinh: Trưởng nam, Trưởng nữ, Con thứ 3... */
export function birthOrderLabel(m: Member): string | null {
  if (m.birth_order == null) return null
  if (m.birth_order === 1) return m.gender === 'male' ? 'Trưởng nam' : 'Trưởng nữ'
  return `Con thứ ${m.birth_order}`
}

export const genderLabel = (g: string) => (g === 'male' ? 'Nam' : 'Nữ')

/** Chữ cái đại diện: chữ đầu của TÊN (từ cuối). "Nguyễn Văn An" → "A". */
export function initialOf(name: string) {
  const parts = name.trim().split(/\s+/)
  return (parts[parts.length - 1]?.charAt(0) ?? '?').toUpperCase()
}
