// Đọc/ghi cài đặt chung và tài khoản. Chỉ admin; RLS + trigger profiles_guard trong database chặn người khác
// và không cho hạ quyền/khóa quản trị viên cuối cùng.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { AccountStatus, Profile, Role } from '../../types/db'
import { FAMILY_QUERY_KEY } from '../tree/useFamilyData'
import type { SettingsValues } from './settingsSchema'

export const PROFILES_QUERY_KEY = ['profiles'] as const

// Số tài khoản của một dòng họ nhỏ hơn nhiều so với giới hạn 1000 dòng/lần của Supabase: tải một lần.
async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at')
  if (error) throw error
  return data as Profile[]
}

/** Mọi tài khoản (RLS: admin thấy tất cả). */
export function useProfiles() {
  return useQuery({ queryKey: PROFILES_QUERY_KEY, queryFn: fetchProfiles })
}

export type ProfilePatch = { role?: Role; status?: AccountStatus; member_id?: number | null }

// .select().single(): nếu RLS lặng lẽ chặn (0 dòng được sửa) thì báo lỗi thay vì tưởng đã lưu.
async function updateProfile(id: string, patch: ProfilePatch) {
  const { error } = await supabase.from('profiles').update(patch).eq('id', id).select('id').single()
  if (error) throw error
}

async function saveSettings(values: SettingsValues) {
  const { error } = await supabase.from('app_settings').update(values).eq('id', true).select('id').single()
  if (error) throw error
}

/** Gửi email đặt lại mật khẩu; link trong email mở trang /reset-password của app. */
async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error) throw error
}

export function useSettingsMutations() {
  const qc = useQueryClient()
  return {
    saveSettings: useMutation({
      mutationFn: saveSettings,
      onSuccess: () => qc.invalidateQueries({ queryKey: FAMILY_QUERY_KEY }),
    }),
    updateProfile: useMutation({
      mutationFn: (v: { id: string; patch: ProfilePatch }) => updateProfile(v.id, v.patch),
      // ['profile'] = hồ sơ của chính mình trong AuthProvider (vd vừa gắn tài khoản mình với người trong cây).
      onSuccess: () =>
        Promise.all([
          qc.invalidateQueries({ queryKey: PROFILES_QUERY_KEY }),
          qc.invalidateQueries({ queryKey: ['profile'] }),
        ]),
    }),
    sendPasswordReset: useMutation({ mutationFn: sendPasswordReset }),
  }
}
