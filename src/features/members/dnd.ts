// Dữ liệu đi kèm khi kéo / thả (dnd-kit).
export type DragData = { memberId: number }

export type DropData =
  | { kind: 'spouse' }
  /** Thả làm con của người đang chọn; partnerId = vợ/chồng là cha/mẹ còn lại (null = chưa rõ) */
  | { kind: 'child'; partnerId: number | null }

export const dragId = (memberId: number) => `m-${memberId}`
