import { describe, expect, it } from 'vitest'
import { demoSettings } from '../tree/demoData'
import { settingsSchema, settingsToForm } from './settingsSchema'

describe('settingsSchema', () => {
  const valid = settingsToForm(demoSettings)

  it('nhận cài đặt hợp lệ và bỏ khoảng trắng thừa ở tên dòng họ', () => {
    const r = settingsSchema.safeParse({ ...valid, family_name: '  Họ Nguyễn  ' })
    expect(r.success && r.data.family_name).toBe('Họ Nguyễn')
  })

  it('bắt buộc tên dòng họ', () => {
    expect(settingsSchema.safeParse({ ...valid, family_name: '   ' }).success).toBe(false)
  })

  it('chỉ nhận các chế độ xem đã có', () => {
    expect(settingsSchema.safeParse({ ...valid, default_view: 'grid' }).success).toBe(false)
  })
})

describe('settingsToForm', () => {
  it('chế độ xem không còn hỗ trợ thì về Dọc', () => {
    expect(settingsToForm({ ...demoSettings, default_view: 'cu' }).default_view).toBe('vertical')
  })
})
