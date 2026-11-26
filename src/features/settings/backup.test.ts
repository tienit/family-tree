import { describe, expect, it } from 'vitest'
import { demoMarriages, demoMembers, demoSettings } from '../tree/demoData'
import { backupFileName, buildBackup, BACKUP_FORMAT } from './backup'

const now = new Date(2026, 10, 27, 9, 30) // 27/11/2026 theo giờ máy

describe('buildBackup', () => {
  const data = { members: [...demoMembers].reverse(), marriages: demoMarriages, settings: demoSettings }
  const backup = buildBackup(data, now)

  it('có định dạng, thời điểm xuất và số lượng', () => {
    expect(backup.format).toBe(BACKUP_FORMAT)
    expect(backup.exported_at).toBe(now.toISOString())
    expect(backup.counts).toEqual({ members: demoMembers.length, marriages: demoMarriages.length })
    expect(backup.settings).toBe(demoSettings)
  })

  it('sắp xếp theo id để các bản sao lưu dễ so sánh', () => {
    const ids = backup.members.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
  })

  it('đọc lại được từ JSON mà không mất dữ liệu', () => {
    expect(JSON.parse(JSON.stringify(backup))).toEqual(backup)
  })
})

describe('backupFileName', () => {
  it('bỏ dấu tiếng Việt, kể cả chữ đ', () => {
    expect(backupFileName('Dòng họ Nguyễn Đình', now)).toBe('gia-pha-dong-ho-nguyen-dinh-2026-11-27.json')
  })

  it('tên toàn ký tự đặc biệt vẫn ra tên file hợp lệ', () => {
    expect(backupFileName('  !!! ', now)).toBe('gia-pha-dong-ho-2026-11-27.json')
  })
})
