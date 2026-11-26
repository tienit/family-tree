import { describe, expect, it } from 'vitest'
import { MIN_PASSWORD, newPasswordSchema } from './schemas'

describe('newPasswordSchema', () => {
  const good = 'a'.repeat(MIN_PASSWORD)

  it('nhận mật khẩu đủ dài và nhập lại khớp', () => {
    expect(newPasswordSchema.safeParse({ password: good, confirmPassword: good }).success).toBe(true)
  })

  it('báo lỗi ở ô nhập lại khi không khớp', () => {
    const r = newPasswordSchema.safeParse({ password: good, confirmPassword: `${good}x` })
    expect(r.success ? [] : r.error.issues.map((i) => i.path.join('.'))).toEqual(['confirmPassword'])
  })

  it('từ chối mật khẩu quá ngắn', () => {
    const short = 'a'.repeat(MIN_PASSWORD - 1)
    expect(newPasswordSchema.safeParse({ password: short, confirmPassword: short }).success).toBe(false)
  })
})
