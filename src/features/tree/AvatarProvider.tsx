import { useMemo, type ReactNode } from 'react'
import type { Member } from '../../types/db'
import { useAvatarUrls } from '../members/api'
import { AvatarUrlContext } from './avatarContext'

const EMPTY = new Map<string, string>()

/** Lấy link ảnh cho mọi thành viên có ảnh (một lần gọi), cho các <Avatar> bên trong dùng. */
export function AvatarProvider({ members, children }: { members: Member[]; children: ReactNode }) {
  const paths = useMemo(() => members.map((m) => m.avatar_path).filter((p): p is string => !!p), [members])
  const { data } = useAvatarUrls(paths)
  return <AvatarUrlContext.Provider value={data ?? EMPTY}>{children}</AvatarUrlContext.Provider>
}
