// Thao tác của người dùng trên hồ sơ của CHÍNH MÌNH. Trigger profiles_guard trong database chỉ cho
// người thường đổi full_name (vai trò, trạng thái, người trong cây chỉ admin đổi được).
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

async function updateOwnName(userId: string, fullName: string) {
  // .select().single(): nếu RLS lặng lẽ chặn (0 dòng) thì báo lỗi thay vì tưởng đã lưu.
  const { error } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', userId).select('id').single()
  if (error) throw error
}

async function changePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

export function useProfileMutations() {
  const qc = useQueryClient()
  return {
    rename: useMutation({
      mutationFn: (v: { userId: string; fullName: string }) => updateOwnName(v.userId, v.fullName),
      // ['profile'] = hồ sơ trong AuthProvider (thanh trên cùng đọc tên từ đó); ['profiles'] = danh sách của admin.
      onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['profile'] }), qc.invalidateQueries({ queryKey: ['profiles'] })]),
    }),
    changePassword: useMutation({ mutationFn: changePassword }),
  }
}
