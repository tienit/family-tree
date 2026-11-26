import { describe, expect, it } from 'vitest'
import { accountActions, countAccounts, filterAccounts, permissionSummary, sortAccounts } from './accounts'
import { DEMO_SELF_ID, demoProfiles } from './demoProfiles'

const byId = (id: string) => demoProfiles.find((p) => p.id === id)!
const names = (list: { full_name: string }[]) => list.map((p) => p.full_name)

describe('sortAccounts', () => {
  it('chờ duyệt lên đầu (mới nhất trước), rồi đang hoạt động theo tên, cuối cùng là đã khóa', () => {
    expect(names(sortAccounts(demoProfiles))).toEqual([
      'Trần Thị Lan', // chờ duyệt, đăng ký 05/03
      'Nguyễn Mai Hoa', // chờ duyệt, đăng ký 02/03
      'Nguyễn Hoàng Đức',
      'Nguyễn Văn Khải',
      'Nguyễn Văn Thạo',
      'Lê Quang Khải', // đã khóa
    ])
  })

  it('không làm thay đổi mảng gốc', () => {
    const before = names(demoProfiles)
    sortAccounts(demoProfiles)
    expect(names(demoProfiles)).toEqual(before)
  })
})

describe('filterAccounts', () => {
  it('tìm không dấu theo tên', () => {
    expect(names(filterAccounts(demoProfiles, 'all', 'khai'))).toEqual(['Nguyễn Văn Khải', 'Lê Quang Khải'])
  })

  it('tìm theo email', () => {
    expect(names(filterAccounts(demoProfiles, 'all', 'MAIHOA@'))).toEqual(['Nguyễn Mai Hoa'])
  })

  it('lọc theo trạng thái kết hợp từ khóa', () => {
    expect(names(filterAccounts(demoProfiles, 'pending', ''))).toEqual(['Nguyễn Mai Hoa', 'Trần Thị Lan'])
    expect(filterAccounts(demoProfiles, 'locked', 'hoa')).toEqual([])
  })
})

describe('countAccounts', () => {
  it('đếm theo trạng thái; vai trò chỉ tính tài khoản đang hoạt động', () => {
    expect(countAccounts(demoProfiles)).toEqual({ all: 6, pending: 2, active: 3, locked: 1, admin: 2, user: 1 })
  })
})

describe('accountActions', () => {
  it('không có thao tác trên tài khoản của chính mình', () => {
    expect(accountActions(byId(DEMO_SELF_ID), DEMO_SELF_ID)).toEqual([])
  })

  it('theo trạng thái', () => {
    expect(accountActions(byId('demo-hoa'), DEMO_SELF_ID)).toEqual(['approve', 'reject'])
    expect(accountActions(byId('demo-duc'), DEMO_SELF_ID)).toEqual(['lock'])
    expect(accountActions(byId('demo-quang'), DEMO_SELF_ID)).toEqual(['unlock'])
  })
})

describe('permissionSummary', () => {
  it('admin bị khóa thì không còn quyền gì', () => {
    expect(permissionSummary({ ...byId('demo-thao'), status: 'locked' })).toBe('Không vào được ứng dụng')
  })
})
