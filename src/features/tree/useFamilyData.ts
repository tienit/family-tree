import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { AppSettings, Marriage, Member } from '../../types/db'

export type FamilyData = { members: Member[]; marriages: Marriage[]; settings: AppSettings }

// Supabase trả tối đa 1000 dòng mỗi lần: tải từng trang cho tới hết (dòng họ lớn vẫn đủ người).
const PAGE = 1000

async function fetchAll<T>(table: 'members' | 'marriages'): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data as T[]))
    if (data.length < PAGE) return rows
  }
}

async function fetchFamily(): Promise<FamilyData> {
  const [members, marriages, settingsRes] = await Promise.all([
    fetchAll<Member>('members'),
    fetchAll<Marriage>('marriages'),
    supabase.from('app_settings').select('*').single(),
  ])
  if (settingsRes.error) throw settingsRes.error
  return { members, marriages, settings: settingsRes.data }
}

export const FAMILY_QUERY_KEY = ['family'] as const

/** Toàn bộ dữ liệu cây (thành viên, hôn nhân, cài đặt). Sửa dữ liệu xong gọi invalidate key này. */
export function useFamilyData() {
  return useQuery({ queryKey: FAMILY_QUERY_KEY, queryFn: fetchFamily })
}
