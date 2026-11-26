import { z } from 'zod'

// Phải khớp với cài đặt "Minimum password length" trong Supabase → Authentication.
export const MIN_PASSWORD = 8

// Bỏ khoảng trắng + chữ thường TRƯỚC khi kiểm tra định dạng email.
const email = z.string().trim().toLowerCase().pipe(z.email({ error: 'Email không hợp lệ' }))

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: 'Hãy nhập mật khẩu' }),
})

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, { error: 'Hãy nhập họ và tên đầy đủ' })
      .max(100, { error: 'Họ tên quá dài' }),
    email,
    password: z.string().min(MIN_PASSWORD, { error: `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự` }),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    error: 'Mật khẩu nhập lại không khớp',
    path: ['confirmPassword'],
  })

/** Trang /reset-password: đặt mật khẩu mới sau khi bấm link trong email. */
export const newPasswordSchema = z
  .object({
    password: z.string().min(MIN_PASSWORD, { error: `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự` }),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    error: 'Mật khẩu nhập lại không khớp',
    path: ['confirmPassword'],
  })

export type SignInValues = z.infer<typeof signInSchema>
export type SignUpValues = z.infer<typeof signUpSchema>
export type NewPasswordValues = z.infer<typeof newPasswordSchema>
