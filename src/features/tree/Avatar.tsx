import { useState } from 'react'
import type { Member } from '../../types/db'
import { useAvatarUrl } from './avatarContext'
import { initialOf } from './format'

type AvatarProps = {
  member: Pick<Member, 'full_name' | 'gender'> & { avatar_path?: string | null; is_deceased?: boolean }
  size: number
  className?: string
  /** Link ảnh xem trước (vd ảnh vừa chọn trong form) – ưu tiên hơn ảnh đã lưu */
  previewUrl?: string | null
}

/** Ảnh đại diện tròn; chưa có ảnh thì hiện chữ cái đầu tên, màu theo giới tính. */
export function Avatar({ member, size, className = '', previewUrl }: AvatarProps) {
  const savedUrl = useAvatarUrl(member.avatar_path)
  const url = previewUrl ?? savedUrl
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        onError={() => setFailedUrl(url)}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full object-cover ${member.is_deceased ? 'grayscale' : ''} ${className}`}
      />
    )
  }

  const tone =
    member.gender === 'male'
      ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
      : 'bg-secondary-fixed text-on-secondary-fixed-variant'
  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${tone} ${className}`}
    >
      {initialOf(member.full_name)}
    </div>
  )
}
