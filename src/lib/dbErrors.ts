// Lỗi từ database (Postgres/PostgREST/Storage) → câu tiếng Việt cho người dùng.
// Trigger trong migration đã raise sẵn câu tiếng Việt (vd "Mẹ phải là thành viên nữ"): giữ nguyên.

const constraintMessages: Record<string, string> = {
  members_birth_partial: 'Ngày sinh chưa hợp lệ: có ngày thì phải có tháng, có tháng thì phải có năm.',
  members_death_partial: 'Ngày mất chưa hợp lệ: có ngày thì phải có tháng, có tháng thì phải có năm.',
  members_birth_valid_day: 'Ngày sinh không tồn tại (vd không có ngày 30/02).',
  members_death_valid_day: 'Ngày mất không tồn tại (vd không có ngày 30/02).',
  members_death_after_birth: 'Ngày mất không được trước ngày sinh.',
  members_gio_pair: 'Ngày giỗ cần có cả ngày và tháng.',
  members_death_info_requires_deceased: 'Người còn sống không thể có ngày mất hoặc ngày giỗ.',
  members_not_own_father: 'Một người không thể là cha của chính mình.',
  members_not_own_mother: 'Một người không thể là mẹ của chính mình.',
  marriages_unique_pair: 'Hai người này đã là vợ chồng rồi.',
  marriages_not_self: 'Không thể kết hôn với chính mình.',
  profiles_member_id_key: 'Người này đã được gắn với một tài khoản khác.',
}

type DbError = { code?: string; message?: string; details?: string | null; hint?: string | null }

export function dbErrorMessage(error: unknown): string {
  if (error instanceof TypeError) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'
  const e = (error ?? {}) as DbError
  const text = `${e.message ?? ''} ${e.details ?? ''}`
  for (const [name, msg] of Object.entries(constraintMessages)) {
    if (text.includes(name)) return msg
  }
  switch (e.code) {
    case 'P0001': // raise exception không kèm mã
    case '23514': // check_violation: trigger của mình raise câu tiếng Việt
      return e.message ?? 'Dữ liệu không hợp lệ.'
    case '42501':
      return 'Bạn không có quyền thực hiện thao tác này.'
    case '23503':
      return 'Người liên quan không còn tồn tại. Hãy tải lại trang.'
    case 'PGRST116':
      return 'Không tìm thấy dữ liệu (có thể đã bị xóa). Hãy tải lại trang.'
  }
  if (/row-level security/i.test(text)) return 'Bạn không có quyền thực hiện thao tác này.'
  if (/payload too large|exceeded the maximum allowed size/i.test(text)) return 'Ảnh quá lớn (tối đa 2 MB).'
  if (/mime type/i.test(text)) return 'Chỉ nhận ảnh JPG, PNG hoặc WebP.'
  return 'Có lỗi xảy ra, hãy thử lại.'
}
