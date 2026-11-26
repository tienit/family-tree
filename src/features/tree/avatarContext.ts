import { createContext, useContext } from 'react'

/** Map: đường dẫn ảnh trong Storage → link xem có hạn. Rỗng = chưa có ảnh nào / đang tải. */
export const AvatarUrlContext = createContext<ReadonlyMap<string, string>>(new Map())

export const useAvatarUrl = (path: string | null | undefined) => {
  const map = useContext(AvatarUrlContext)
  return path ? map.get(path) : undefined
}
