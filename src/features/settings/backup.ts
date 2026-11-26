// Tạo bản sao lưu JSON của toàn bộ cây (hàm thuần, có test trong backup.test.ts).
import type { AppSettings, Marriage, Member } from '../../types/db'
import { normalizeVi } from '../tree/model'
import type { FamilyData } from '../tree/useFamilyData'

export const BACKUP_FORMAT = 'gia-pha-backup'
export const BACKUP_VERSION = 1

export type Backup = {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exported_at: string
  family_name: string
  counts: { members: number; marriages: number }
  settings: AppSettings
  members: Member[]
  marriages: Marriage[]
}

export function buildBackup(data: FamilyData, now = new Date()): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exported_at: now.toISOString(),
    family_name: data.settings.family_name,
    counts: { members: data.members.length, marriages: data.marriages.length },
    settings: data.settings,
    members: [...data.members].sort((a, b) => a.id - b.id),
    marriages: [...data.marriages].sort((a, b) => a.id - b.id),
  }
}

/** "Dòng họ Nguyễn Đình" + ngày → "gia-pha-dong-ho-nguyen-dinh-2026-11-27.json" (theo giờ máy người dùng). */
export function backupFileName(familyName: string, now = new Date()): string {
  const slug =
    normalizeVi(familyName)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'dong-ho'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `gia-pha-${slug}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}
