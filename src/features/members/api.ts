// Các thao tác GHI dữ liệu thành viên (chỉ admin; RLS trong database chặn người khác).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { TablesInsert, TablesUpdate } from '../../types/database'
import type { Marriage, Member } from '../../types/db'
import { FAMILY_QUERY_KEY } from '../tree/useFamilyData'

export type MemberInput = TablesInsert<'members'>
export type MemberPatch = TablesUpdate<'members'>

const AVATAR_BUCKET = 'avatars'

// ---------- Ảnh đại diện ----------

/** Thu nhỏ ảnh về tối đa 512px và nén WebP (ảnh điện thoại 5–10 MB → ~50 KB). */
export async function resizeImage(file: File, max = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Không đọc được ảnh'))), 'image/webp', 0.85),
  )
}

async function uploadAvatar(memberId: number, file: File): Promise<string> {
  const blob = await resizeImage(file)
  // Tên file mới mỗi lần để trình duyệt không hiện ảnh cũ trong bộ nhớ đệm.
  const path = `members/${memberId}/${Date.now()}.webp`
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, blob, { contentType: 'image/webp' })
  if (error) throw error
  return path
}

async function removeAvatar(path: string | null | undefined) {
  if (!path) return
  // Xóa ảnh cũ: lỗi ở đây không chặn thao tác chính.
  await supabase.storage.from(AVATAR_BUCKET).remove([path])
}

/**
 * Link xem ảnh (bucket riêng tư → signed URL có hạn 1 giờ). Lấy một lần cho cả danh sách.
 * Trả về Map: đường dẫn ảnh → URL.
 */
export function useAvatarUrls(paths: string[]) {
  const sorted = [...new Set(paths)].sort()
  return useQuery({
    queryKey: ['avatar-urls', sorted],
    enabled: sorted.length > 0,
    staleTime: 50 * 60 * 1000, // link sống 60 phút, làm mới trước khi hết hạn
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrls(sorted, 60 * 60)
      if (error) throw error
      const map = new Map<string, string>()
      for (const item of data) if (item.signedUrl && item.path) map.set(item.path, item.signedUrl)
      return map
    },
  })
}

// ---------- Thành viên ----------

async function createMember(input: MemberInput, avatar: File | null): Promise<Member> {
  const { data, error } = await supabase.from('members').insert(input).select().single()
  if (error) throw error
  if (!avatar) return data
  const path = await uploadAvatar(data.id, avatar)
  const res = await supabase.from('members').update({ avatar_path: path }).eq('id', data.id).select().single()
  if (res.error) throw res.error
  return res.data
}

async function updateMember(id: number, patch: MemberPatch, avatar: File | null | 'remove', oldPath: string | null) {
  let avatar_path: string | null | undefined
  if (avatar === 'remove') avatar_path = null
  else if (avatar) avatar_path = await uploadAvatar(id, avatar)
  const { data, error } = await supabase
    .from('members')
    .update(avatar_path !== undefined ? { ...patch, avatar_path } : patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  if (avatar_path !== undefined && oldPath && oldPath !== avatar_path) await removeAvatar(oldPath)
  return data
}

async function deleteMember(member: Member) {
  const { error } = await supabase.from('members').delete().eq('id', member.id)
  if (error) throw error
  await removeAvatar(member.avatar_path)
}

// ---------- Quan hệ ----------

async function setParents(childId: number, father_id: number | null, mother_id: number | null) {
  const { error } = await supabase.from('members').update({ father_id, mother_id }).eq('id', childId)
  if (error) throw error
}

/**
 * Thêm vợ/chồng. Nếu người được thêm là dâu/rể (không có cha mẹ trong cây) thì cho cùng Đời với người phối ngẫu,
 * để số liệu "Đời" trong database khớp với cây.
 */
async function addMarriage(a: Member, b: Member, existing: Marriage[]) {
  const husband = a.gender === 'male' ? a : b
  const wife = a.gender === 'male' ? b : a
  const spouse_order = existing.filter((m) => m.husband_id === husband.id).length + 1
  const { error } = await supabase.from('marriages').insert({ husband_id: husband.id, wife_id: wife.id, spouse_order })
  if (error) throw error
  for (const [inLaw, partner] of [
    [b, a],
    [a, b],
  ] as const) {
    if (inLaw.father_id == null && inLaw.mother_id == null && inLaw.generation !== partner.generation) {
      const res = await supabase.from('members').update({ generation: partner.generation }).eq('id', inLaw.id)
      if (res.error) throw res.error
      break
    }
  }
}

async function updateMarriage(id: number, patch: TablesUpdate<'marriages'>) {
  const { error } = await supabase.from('marriages').update(patch).eq('id', id)
  if (error) throw error
}

async function deleteMarriage(id: number) {
  const { error } = await supabase.from('marriages').delete().eq('id', id)
  if (error) throw error
}

/** Mọi thao tác ghi: xong thì tải lại dữ liệu cây. */
export function useMemberMutations() {
  const qc = useQueryClient()
  const onSuccess = () => qc.invalidateQueries({ queryKey: FAMILY_QUERY_KEY })
  return {
    create: useMutation({ mutationFn: (v: { input: MemberInput; avatar: File | null }) => createMember(v.input, v.avatar), onSuccess }),
    update: useMutation({
      mutationFn: (v: { id: number; patch: MemberPatch; avatar: File | null | 'remove'; oldPath: string | null }) =>
        updateMember(v.id, v.patch, v.avatar, v.oldPath),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: deleteMember, onSuccess }),
    setParents: useMutation({
      mutationFn: (v: { childId: number; fatherId: number | null; motherId: number | null }) => setParents(v.childId, v.fatherId, v.motherId),
      onSuccess,
    }),
    addMarriage: useMutation({ mutationFn: (v: { a: Member; b: Member; existing: Marriage[] }) => addMarriage(v.a, v.b, v.existing), onSuccess }),
    updateMarriage: useMutation({ mutationFn: (v: { id: number; patch: TablesUpdate<'marriages'> }) => updateMarriage(v.id, v.patch), onSuccess }),
    deleteMarriage: useMutation({ mutationFn: deleteMarriage, onSuccess }),
  }
}
