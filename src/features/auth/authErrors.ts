import { isAuthError } from '@supabase/supabase-js'

// Mã lỗi của Supabase Auth → câu tiếng Việt dễ hiểu.
const messages: Record<string, string> = {
  invalid_credentials: 'Email hoặc mật khẩu không đúng.',
  user_already_exists: 'Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.',
  email_exists: 'Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.',
  weak_password: 'Mật khẩu quá yếu. Hãy dùng ít nhất 8 ký tự, nên có cả chữ và số.',
  email_address_invalid: 'Địa chỉ email không hợp lệ.',
  email_not_confirmed: 'Email chưa được xác nhận. Hãy mở hộp thư và bấm link xác nhận.',
  signup_disabled: 'Hiện đang tạm dừng đăng ký tài khoản mới.',
  over_request_rate_limit: 'Bạn thao tác quá nhanh. Hãy đợi một lát rồi thử lại.',
  over_email_send_rate_limit: 'Đã gửi quá nhiều email. Hãy đợi một lát rồi thử lại.',
  user_banned: 'Tài khoản này đã bị chặn đăng nhập.',
  same_password: 'Mật khẩu mới phải khác mật khẩu cũ.',
  session_not_found: 'Phiên đặt lại mật khẩu đã hết hạn. Hãy nhờ quản trị viên gửi lại email.',
  user_not_found: 'Không tìm thấy tài khoản với email này.',
}

export function authErrorMessage(error: unknown): string {
  if (isAuthError(error) && error.code && messages[error.code]) return messages[error.code]
  if (error instanceof TypeError) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'
  return 'Có lỗi xảy ra, hãy thử lại. Nếu vẫn lỗi, báo cho quản trị viên.'
}
