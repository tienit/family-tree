// Dữ liệu mẫu (giả) dùng cho unit test và trang /demo khi chạy local. Không ghi vào database.
import type { AppSettings, Marriage, Member } from '../../types/db'

const T = '2026-01-01T00:00:00Z'

function m(
  id: number,
  full_name: string,
  gender: 'male' | 'female',
  generation: number,
  extra: Partial<Member> = {},
): Member {
  return {
    id,
    full_name,
    gender,
    generation,
    nickname: null,
    birth_year: null,
    birth_month: null,
    birth_day: null,
    is_deceased: false,
    death_year: null,
    death_month: null,
    death_day: null,
    gio_lunar_day: null,
    gio_lunar_month: null,
    gio_lunar_leap: false,
    birth_order: null,
    father_id: null,
    mother_id: null,
    occupation: null,
    burial_place: null,
    bio: null,
    avatar_path: null,
    created_at: T,
    updated_at: T,
    ...extra,
  }
}

function mar(id: number, husband_id: number, wife_id: number, extra: Partial<Marriage> = {}): Marriage {
  return { id, husband_id, wife_id, status: 'married', spouse_order: 1, married_year: null, created_at: T, updated_at: T, ...extra }
}

const dead = (birth: number, death: number, gio?: [number, number]): Partial<Member> => ({
  birth_year: birth,
  is_deceased: true,
  death_year: death,
  gio_lunar_day: gio?.[0] ?? null,
  gio_lunar_month: gio?.[1] ?? null,
})

export const demoMembers: Member[] = [
  // Đời 1: cụ tổ + cụ bà
  m(1, 'Nguyễn Văn Phúc', 'male', 1, { ...dead(1905, 1978, [12, 3]), nickname: 'Cụ Phúc', occupation: 'Thầy đồ', burial_place: 'Nghĩa trang làng Đông' }),
  m(2, 'Trần Thị Lành', 'female', 1, dead(1910, 1990, [8, 10])),

  // Đời 2: 3 người con
  m(3, 'Nguyễn Văn Đức', 'male', 2, { ...dead(1930, 2005, [20, 6]), birth_order: 1, father_id: 1, mother_id: 2 }),
  m(4, 'Nguyễn Thị Hiền', 'female', 2, { birth_year: 1934, birth_order: 2, father_id: 1, mother_id: 2 }),
  m(5, 'Nguyễn Văn Tâm', 'male', 2, { birth_year: 1938, birth_order: 3, father_id: 1, mother_id: 2 }),
  // Dâu/rể đời 2 (generation để mặc định 1 để kiểm tra "đời hiệu dụng")
  m(6, 'Lê Thị Mai', 'female', 1, { birth_year: 1932 }), // vợ cả ông Đức
  m(7, 'Phạm Thị Cúc', 'female', 1, { birth_year: 1940 }), // vợ hai ông Đức
  m(8, 'Hoàng Văn Bình', 'male', 1, { birth_year: 1930 }), // chồng bà Hiền
  m(9, 'Đỗ Thị Thu', 'female', 1, { birth_year: 1941 }), // vợ cũ ông Tâm
  m(10, 'Vũ Thị Hạnh', 'female', 1, { birth_year: 1945 }), // vợ ông Tâm

  // Đời 3
  m(11, 'Nguyễn Văn An', 'male', 3, { birth_year: 1955, birth_month: 4, birth_day: 2, birth_order: 1, father_id: 3, mother_id: 6, occupation: 'Kỹ sư' }),
  m(12, 'Nguyễn Thị Bích', 'female', 3, { birth_year: 1958, birth_order: 2, father_id: 3, mother_id: 6 }),
  m(13, 'Nguyễn Văn Cường', 'male', 3, { birth_year: 1965, birth_order: 3, father_id: 3, mother_id: 7 }),
  m(14, 'Hoàng Thị Duyên', 'female', 3, { birth_year: 1956, birth_order: 1, father_id: 8, mother_id: 4 }),
  m(15, 'Nguyễn Văn Dũng', 'male', 3, { birth_year: 1966, birth_order: 1, father_id: 5, mother_id: 9 }),
  m(16, 'Nguyễn Thị Giang', 'female', 3, { birth_year: 1972, birth_order: 2, father_id: 5, mother_id: 10 }),
  m(17, 'Trịnh Thị Hoa', 'female', 1, { birth_year: 1957 }), // vợ ông An

  // Đời 4
  m(18, 'Nguyễn Minh Khôi', 'male', 4, { birth_year: 1985, birth_order: 1, father_id: 11, mother_id: 17 }),
  m(19, 'Nguyễn Thu Lan', 'female', 4, { birth_year: 1988, birth_order: 2, father_id: 11, mother_id: 17 }),
  m(20, 'Nguyễn Gia Minh', 'male', 4, { birth_year: 1992, birth_order: 1, father_id: 13 }),

  // Đời 5
  m(21, 'Nguyễn Minh Nhật', 'male', 5, { birth_year: 2015, birth_order: 1, father_id: 18 }),
]

export const demoMarriages: Marriage[] = [
  mar(1, 1, 2),
  mar(2, 3, 6, { spouse_order: 1, married_year: 1953 }),
  mar(3, 3, 7, { spouse_order: 2, married_year: 1962 }),
  mar(4, 8, 4, { married_year: 1954 }),
  mar(5, 5, 9, { status: 'divorced', spouse_order: 1 }),
  mar(6, 5, 10, { spouse_order: 2 }),
  mar(7, 11, 17, { married_year: 1983 }),
]

export const demoSettings: AppSettings = {
  id: true,
  family_name: 'Dòng họ Nguyễn (dữ liệu mẫu)',
  default_view: 'vertical',
  auto_collapse: false,
  show_death_dates: true,
  updated_at: T,
}

/** Người đang đăng nhập (giả) trong trang demo: ông Nguyễn Văn An. */
export const demoSelfMemberId = 11
