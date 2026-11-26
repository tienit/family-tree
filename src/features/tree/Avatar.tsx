import type { Member } from '../../types/db'
import { initialOf } from './format'

type AvatarProps = {
  member: Pick<Member, 'full_name' | 'gender'>
  size: number
  className?: string
}

/** Ảnh đại diện. Tạm thời là chữ cái đầu tên, màu theo giới tính (ảnh thật làm ở bước 6). */
export function Avatar({ member, size, className = '' }: AvatarProps) {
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
