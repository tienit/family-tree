// "Vị trí của tôi trong cây": hàm thuần, có test trong position.test.ts.
import type { Member } from '../../types/db'
import { compareSiblings, spousesOf, type FamilyGraph, type SpouseLink } from '../tree/model'

export type SelfPosition = {
  member: Member
  /** Đời hiệu dụng (dâu/rể lấy theo người phối ngẫu) */
  generation: number
  father: Member | null
  mother: Member | null
  /** Tổ tiên theo dòng cha (không có cha thì theo dòng mẹ), từ cụ tổ xuống tới cha/mẹ của người này */
  lineage: Member[]
  siblings: Member[]
  spouses: SpouseLink[]
  children: Member[]
  /** Số hậu duệ (con, cháu, chắt...) */
  descendantCount: number
}

/** Dòng tổ tiên từ cụ tổ xuống; có chặn vòng lặp phòng dữ liệu sai. */
function lineageOf(graph: FamilyGraph, member: Member): Member[] {
  const chain: Member[] = []
  const seen = new Set([member.id])
  let cur: Member | undefined = member
  while (cur) {
    const parentId: number | null = cur.father_id ?? cur.mother_id
    const parent: Member | undefined = parentId != null ? graph.members.get(parentId) : undefined
    if (!parent || seen.has(parent.id)) break
    seen.add(parent.id)
    chain.push(parent)
    cur = parent
  }
  return chain.reverse()
}

/** Gom thông tin vị trí của một người trong cây; null nếu không có người đó (vd đã bị xóa). */
export function describePosition(graph: FamilyGraph, memberId: number | null): SelfPosition | null {
  const member = memberId != null ? graph.members.get(memberId) : undefined
  if (!member) return null

  const all = [...graph.members.values()]
  const father = member.father_id != null ? (graph.members.get(member.father_id) ?? null) : null
  const mother = member.mother_id != null ? (graph.members.get(member.mother_id) ?? null) : null
  const siblings = all
    .filter((o) => o.id !== member.id && ((father && o.father_id === father.id) || (mother && o.mother_id === mother.id)))
    .sort(compareSiblings)
  const children = all.filter((o) => o.father_id === member.id || o.mother_id === member.id).sort(compareSiblings)

  // Đếm hậu duệ theo từng lớp, chặn vòng lặp.
  const seen = new Set<number>([member.id])
  let layer = children
  let descendantCount = 0
  while (layer.length) {
    const next: Member[] = []
    for (const c of layer) {
      if (seen.has(c.id)) continue
      seen.add(c.id)
      descendantCount++
      for (const o of all) if (o.father_id === c.id || o.mother_id === c.id) next.push(o)
    }
    layer = next
  }

  return {
    member,
    generation: graph.generationOf.get(member.id) ?? member.generation,
    father,
    mother,
    lineage: lineageOf(graph, member),
    siblings,
    spouses: spousesOf(graph, member.id),
    children,
    descendantCount,
  }
}
