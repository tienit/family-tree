// Mô hình cây gia phả: hàm thuần (không React, không Supabase) nên test được dễ dàng.
//
// Khái niệm "đơn vị gia đình" (unit):
//   - Mỗi người trong huyết thống (hoặc tổ tiên gốc) là chủ một unit.
//   - Vợ/chồng "từ ngoài vào" (dâu, rể: không có cha mẹ trong cây) được gắn vào unit của người phối ngẫu,
//     vẽ cạnh nhau như một cặp.
//   - Con cái nối từ unit của cha (nếu cha có trong cây) hoặc của mẹ.
//   - Nếu cả hai vợ chồng đều là người trong họ (đều có cha mẹ trong cây) thì mỗi người một unit,
//     nối với nhau bằng đường "hôn nhân" riêng.

import type { Marriage, Member } from '../../types/db'

export type SpouseLink = { member: Member; marriage: Marriage }

export type Unit = {
  id: string
  primary: Member
  /** Vợ/chồng từ ngoài vào, sắp theo spouse_order */
  spouses: SpouseLink[]
  parentUnitId: string | null
  childUnitIds: string[]
  /** Độ sâu tính từ gốc (gốc = 0) */
  depth: number
}

export type CrossMarriage = { marriage: Marriage; husbandUnitId: string; wifeUnitId: string }

export type FamilyGraph = {
  units: Map<string, Unit>
  /** member id → unit id chứa người đó (kể cả dâu/rể) */
  unitOf: Map<number, string>
  rootUnitIds: string[]
  crossMarriages: CrossMarriage[]
  members: Map<number, Member>
  /** Đời "hiệu dụng": dâu/rể lấy theo đời của người phối ngẫu */
  generationOf: Map<number, number>
}

export const unitIdFor = (memberId: number) => `u${memberId}`

/** Sắp anh/chị/em: thứ tự sinh → năm sinh → id. */
export function compareSiblings(a: Member, b: Member) {
  const ao = a.birth_order ?? Number.MAX_SAFE_INTEGER
  const bo = b.birth_order ?? Number.MAX_SAFE_INTEGER
  if (ao !== bo) return ao - bo
  const ay = a.birth_year ?? Number.MAX_SAFE_INTEGER
  const by = b.birth_year ?? Number.MAX_SAFE_INTEGER
  if (ay !== by) return ay - by
  return a.id - b.id
}

export function buildFamilyGraph(memberList: Member[], marriageList: Marriage[]): FamilyGraph {
  const members = new Map(memberList.map((m) => [m.id, m]))
  const hasParents = (m: Member) =>
    (m.father_id != null && members.has(m.father_id)) || (m.mother_id != null && members.has(m.mother_id))

  // Danh sách hôn nhân của từng người (chỉ tính khi cả hai đều có trong dữ liệu)
  const marriagesOf = new Map<number, Marriage[]>()
  for (const mar of marriageList) {
    if (!members.has(mar.husband_id) || !members.has(mar.wife_id)) continue
    for (const id of [mar.husband_id, mar.wife_id]) {
      if (!marriagesOf.has(id)) marriagesOf.set(id, [])
      marriagesOf.get(id)!.push(mar)
    }
  }
  const spouseId = (mar: Marriage, self: number) => (mar.husband_id === self ? mar.wife_id : mar.husband_id)
  const byMarriageOrder = (a: Marriage, b: Marriage) => a.spouse_order - b.spouse_order || a.id - b.id

  // 1) Chọn "chủ" cho mỗi dâu/rể (người không có cha mẹ trong cây).
  //    Ưu tiên người phối ngẫu có cha mẹ trong cây; nếu cả hai đều là gốc (cặp thủy tổ) thì gắn vợ vào chồng.
  const hostOf = new Map<number, { hostId: number; marriage: Marriage }>()
  for (const m of memberList) {
    if (hasParents(m)) continue
    const mars = [...(marriagesOf.get(m.id) ?? [])].sort(byMarriageOrder)
    const withBlood = mars.find((mar) => hasParents(members.get(spouseId(mar, m.id))!))
    if (withBlood) {
      hostOf.set(m.id, { hostId: spouseId(withBlood, m.id), marriage: withBlood })
      continue
    }
    // Cặp gốc: vợ gắn vào chồng (chồng không bị gắn vào ai khác)
    if (m.gender === 'female') {
      const toRootHusband = mars.find((mar) => mar.wife_id === m.id)
      if (toRootHusband) hostOf.set(m.id, { hostId: toRootHusband.husband_id, marriage: toRootHusband })
    }
  }
  // Không cho "chủ" lại là người được gắn (tránh chuỗi gắn): nếu chủ cũng là dâu/rể thì bỏ gắn.
  for (const [id, { hostId }] of hostOf) {
    if (hostOf.has(hostId)) hostOf.delete(id)
  }

  // 2) Tạo unit cho mọi người không bị gắn vào ai.
  const units = new Map<string, Unit>()
  const unitOf = new Map<number, string>()
  for (const m of memberList) {
    if (hostOf.has(m.id)) continue
    const id = unitIdFor(m.id)
    units.set(id, { id, primary: m, spouses: [], parentUnitId: null, childUnitIds: [], depth: 0 })
    unitOf.set(m.id, id)
  }
  for (const [memberId, { hostId, marriage }] of hostOf) {
    const unit = units.get(unitIdFor(hostId))!
    unit.spouses.push({ member: members.get(memberId)!, marriage })
    unitOf.set(memberId, unit.id)
  }
  for (const unit of units.values()) {
    unit.spouses.sort((a, b) => byMarriageOrder(a.marriage, b.marriage))
  }

  // 3) Nối con → unit của cha (hoặc mẹ).
  for (const unit of units.values()) {
    const p = unit.primary
    const parentMemberId =
      p.father_id != null && members.has(p.father_id)
        ? p.father_id
        : p.mother_id != null && members.has(p.mother_id)
          ? p.mother_id
          : null
    if (parentMemberId == null) continue
    const parentUnitId = unitOf.get(parentMemberId)!
    if (parentUnitId === unit.id) continue
    unit.parentUnitId = parentUnitId
  }
  const childrenOf = new Map<string, Unit[]>()
  for (const unit of units.values()) {
    if (!unit.parentUnitId) continue
    if (!childrenOf.has(unit.parentUnitId)) childrenOf.set(unit.parentUnitId, [])
    childrenOf.get(unit.parentUnitId)!.push(unit)
  }
  for (const [parentId, kids] of childrenOf) {
    kids.sort((a, b) => compareSiblings(a.primary, b.primary))
    units.get(parentId)!.childUnitIds = kids.map((k) => k.id)
  }

  // 4) Gốc + độ sâu (duyệt theo chiều rộng; có chống vòng lặp phòng dữ liệu hỏng).
  const rootUnitIds = [...units.values()]
    .filter((u) => !u.parentUnitId)
    .sort((a, b) => a.primary.generation - b.primary.generation || compareSiblings(a.primary, b.primary))
    .map((u) => u.id)
  const seen = new Set<string>()
  const queue = rootUnitIds.map((id) => ({ id, depth: 0 }))
  while (queue.length) {
    const { id, depth } = queue.shift()!
    if (seen.has(id)) continue
    seen.add(id)
    const unit = units.get(id)!
    unit.depth = depth
    for (const c of unit.childUnitIds) queue.push({ id: c, depth: depth + 1 })
  }

  // 5) Hôn nhân giữa hai người cùng trong họ (hai unit khác nhau).
  const crossMarriages: CrossMarriage[] = []
  for (const mar of marriageList) {
    const hu = unitOf.get(mar.husband_id)
    const wu = unitOf.get(mar.wife_id)
    if (hu && wu && hu !== wu) crossMarriages.push({ marriage: mar, husbandUnitId: hu, wifeUnitId: wu })
  }

  // 6) Đời hiệu dụng.
  const generationOf = new Map<number, number>()
  for (const unit of units.values()) {
    generationOf.set(unit.primary.id, unit.primary.generation)
    for (const s of unit.spouses) generationOf.set(s.member.id, unit.primary.generation)
  }

  return { units, unitOf, rootUnitIds, crossMarriages, members, generationOf }
}

/** Tổ tiên trực hệ của một unit (không gồm chính nó), từ gần tới xa. */
export function ancestorUnitIds(graph: FamilyGraph, unitId: string): string[] {
  const out: string[] = []
  const seen = new Set([unitId])
  let cur = graph.units.get(unitId)?.parentUnitId ?? null
  while (cur && !seen.has(cur)) {
    out.push(cur)
    seen.add(cur)
    cur = graph.units.get(cur)?.parentUnitId ?? null
  }
  return out
}

/** Toàn bộ hậu duệ của một unit (không gồm chính nó). */
export function descendantUnitIds(graph: FamilyGraph, unitId: string): string[] {
  const out: string[] = []
  const seen = new Set([unitId])
  const stack = [...(graph.units.get(unitId)?.childUnitIds ?? [])]
  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    out.push(id)
    stack.push(...(graph.units.get(id)?.childUnitIds ?? []))
  }
  return out
}

/** Huyết thống của một unit: tổ tiên + chính nó + hậu duệ. */
export function lineageUnitIds(graph: FamilyGraph, unitId: string): Set<string> {
  return new Set([...ancestorUnitIds(graph, unitId), unitId, ...descendantUnitIds(graph, unitId)])
}

export type Branch = { unitId: string; label: string }

/** Các nhánh = con của (các) gốc đầu tiên. Dùng cho bộ lọc "Tất cả các nhánh / Nhánh ...". */
export function listBranches(graph: FamilyGraph): Branch[] {
  const out: Branch[] = []
  for (const rootId of graph.rootUnitIds) {
    const root = graph.units.get(rootId)!
    if (!root.childUnitIds.length) continue
    for (const cid of root.childUnitIds) {
      const c = graph.units.get(cid)!
      out.push({ unitId: cid, label: c.primary.full_name })
    }
  }
  return out
}

/** Mọi vợ/chồng của một người (kể cả hôn nhân giữa hai người cùng trong họ), sắp theo thứ tự cưới. */
export function spousesOf(graph: FamilyGraph, memberId: number): SpouseLink[] {
  const out: SpouseLink[] = []
  const unit = graph.units.get(graph.unitOf.get(memberId) ?? '')
  if (unit) {
    if (unit.primary.id === memberId) out.push(...unit.spouses)
    else {
      const link = unit.spouses.find((s) => s.member.id === memberId)
      if (link) out.push({ member: unit.primary, marriage: link.marriage })
    }
  }
  for (const c of graph.crossMarriages) {
    const other = c.marriage.husband_id === memberId ? c.marriage.wife_id : c.marriage.wife_id === memberId ? c.marriage.husband_id : null
    if (other != null) out.push({ member: graph.members.get(other)!, marriage: c.marriage })
  }
  return out.sort((a, b) => a.marriage.spouse_order - b.marriage.spouse_order || a.marriage.id - b.marriage.id)
}

/** Người "chờ xếp nhánh": chưa có cha mẹ, vợ chồng hay con trong cây. */
export function unassignedMemberIds(graph: FamilyGraph): Set<number> {
  const linked = new Set<number>()
  for (const m of graph.members.values()) {
    for (const p of [m.father_id, m.mother_id]) {
      if (p != null && graph.members.has(p)) {
        linked.add(p)
        linked.add(m.id)
      }
    }
  }
  for (const u of graph.units.values()) {
    if (u.spouses.length) {
      linked.add(u.primary.id)
      for (const s of u.spouses) linked.add(s.member.id)
    }
  }
  for (const c of graph.crossMarriages) {
    linked.add(c.marriage.husband_id)
    linked.add(c.marriage.wife_id)
  }
  return new Set([...graph.members.keys()].filter((id) => !linked.has(id)))
}

/** Mọi con cháu (theo cha HOẶC mẹ) của một người – dùng để không cho chọn con cháu làm cha/mẹ. */
export function memberDescendantIds(members: Iterable<Member>, memberId: number): Set<number> {
  const childrenOf = new Map<number, number[]>()
  for (const m of members) {
    for (const p of [m.father_id, m.mother_id]) {
      if (p == null) continue
      if (!childrenOf.has(p)) childrenOf.set(p, [])
      childrenOf.get(p)!.push(m.id)
    }
  }
  const out = new Set<number>()
  const stack = [...(childrenOf.get(memberId) ?? [])]
  while (stack.length) {
    const id = stack.pop()!
    if (out.has(id) || id === memberId) continue
    out.add(id)
    stack.push(...(childrenOf.get(id) ?? []))
  }
  return out
}

/** Chuẩn hóa để tìm tên tiếng Việt không dấu: "Nguyễn Đức" → "nguyen duc". */
export function normalizeVi(s: string) {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

export function searchMembers(graph: FamilyGraph, query: string): number[] {
  const q = normalizeVi(query)
  if (!q) return []
  const hits: number[] = []
  for (const m of graph.members.values()) {
    const hay = normalizeVi(`${m.full_name} ${m.nickname ?? ''}`)
    if (hay.includes(q)) hits.push(m.id)
  }
  return hits
}

export type GenerationStat = { generation: number; total: number; male: number; female: number; deceased: number }

export function generationStats(graph: FamilyGraph): { overall: GenerationStat; byGeneration: GenerationStat[] } {
  const empty = (generation: number): GenerationStat => ({ generation, total: 0, male: 0, female: 0, deceased: 0 })
  const overall = empty(0)
  const map = new Map<number, GenerationStat>()
  for (const m of graph.members.values()) {
    const g = graph.generationOf.get(m.id) ?? m.generation
    if (!map.has(g)) map.set(g, empty(g))
    for (const s of [overall, map.get(g)!]) {
      s.total++
      if (m.gender === 'male') s.male++
      else s.female++
      if (m.is_deceased) s.deceased++
    }
  }
  return { overall, byGeneration: [...map.values()].sort((a, b) => a.generation - b.generation) }
}
