import { describe, expect, it } from 'vitest'
import { memberSchema, toFormValues, toMemberInput } from './memberSchema'

const base = toFormValues()
const parse = (patch: Partial<typeof base>) => memberSchema.safeParse({ ...base, full_name: 'Nguyễn Văn A', ...patch })
const errorPaths = (patch: Partial<typeof base>) => {
  const r = parse(patch)
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'))
}

describe('memberSchema', () => {
  it('chỉ cần họ tên + giới tính', () => {
    const r = parse({})
    expect(r.success).toBe(true)
  })

  it('bắt buộc họ tên', () => {
    expect(errorPaths({ full_name: '   ' })).toContain('full_name')
  })

  it('cho phép chỉ biết năm sinh', () => {
    const r = parse({ birth_year: '1920' })
    expect(r.success && r.data.birth_year).toBe(1920)
  })

  it('có tháng mà không có năm → lỗi', () => {
    expect(errorPaths({ birth_month: '5' })).toContain('birth_year')
  })

  it('30/02 không tồn tại, 29/02 năm nhuận thì được', () => {
    expect(errorPaths({ birth_year: '1950', birth_month: '2', birth_day: '30' })).toContain('birth_day')
    expect(parse({ birth_year: '1924', birth_month: '2', birth_day: '29' }).success).toBe(true)
    expect(errorPaths({ birth_year: '1923', birth_month: '2', birth_day: '29' })).toContain('birth_day')
  })

  it('chữ trong ô số → lỗi', () => {
    expect(errorPaths({ birth_year: 'abc' })).toContain('birth_year')
  })

  it('năm mất trước năm sinh → lỗi; cùng năm nhưng thiếu tháng → được', () => {
    expect(errorPaths({ is_deceased: true, birth_year: '1950', death_year: '1940' })).toContain('death_year')
    expect(parse({ is_deceased: true, birth_year: '1950', birth_month: '6', death_year: '1950' }).success).toBe(true)
    expect(errorPaths({ is_deceased: true, birth_year: '1950', birth_month: '6', death_year: '1950', death_month: '3' })).toContain('death_year')
  })

  it('giỗ phải có cả ngày và tháng', () => {
    expect(errorPaths({ is_deceased: true, gio_lunar_day: '15' })).toContain('gio_lunar_day')
    expect(parse({ is_deceased: true, gio_lunar_day: '15', gio_lunar_month: '7' }).success).toBe(true)
  })

  it('người còn sống: bỏ qua ngày mất/giỗ đã nhập dở', () => {
    const r = parse({ is_deceased: false, death_year: '1990', gio_lunar_day: '3' })
    expect(r.success).toBe(true)
    const input = toMemberInput(r.success ? r.data : (null as never))
    expect(input.death_year).toBeNull()
    expect(input.gio_lunar_day).toBeNull()
  })

  it('có cha/mẹ thì không gửi Đời (database tự tính)', () => {
    const withFather = memberSchema.parse({ ...base, full_name: 'X', father_id: '3', generation: '9' })
    expect('generation' in toMemberInput(withFather)).toBe(false)
    const root = memberSchema.parse({ ...base, full_name: 'X', generation: '1' })
    expect(toMemberInput(root).generation).toBe(1)
  })

  it('chuỗi rỗng → null', () => {
    const r = memberSchema.parse({ ...base, full_name: 'X', nickname: '  ', occupation: '' })
    expect(r.nickname).toBeNull()
    expect(r.occupation).toBeNull()
    expect(r.father_id).toBeNull()
  })
})
