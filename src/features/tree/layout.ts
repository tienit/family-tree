// Tính vị trí các unit bằng dagre. Hàm thuần: nhận danh sách unit đang hiển thị, trả về toạ độ.
import dagre from '@dagrejs/dagre'
import type { FamilyGraph, Unit } from './model'

export type ViewMode = 'vertical' | 'lineage' | 'mindmap'
export type Direction = 'TB' | 'LR'

export const directionOf = (mode: ViewMode): Direction => (mode === 'mindmap' ? 'LR' : 'TB')

// Kích thước thẻ (px) – dùng chung với UnitNode.tsx để layout khớp với giao diện.
export const SIZE = {
  // Chế độ Dọc / Huyết thống: thẻ dọc, avatar tròn nhô lên trên
  card: { width: 120, height: 150, gap: 12 },
  // Chế độ Mindmap: thẻ ngang, vợ/chồng là các dòng bên dưới
  row: { width: 240, baseHeight: 72, spouseRow: 28 },
} as const

export function unitSize(unit: Unit, dir: Direction, showSpouses: boolean) {
  const spouses = showSpouses ? unit.spouses.length : 0
  if (dir === 'TB') {
    const n = 1 + spouses
    return { width: n * SIZE.card.width + (n - 1) * SIZE.card.gap, height: SIZE.card.height }
  }
  return { width: SIZE.row.width, height: SIZE.row.baseHeight + spouses * SIZE.row.spouseRow }
}

export type Positioned = { unit: Unit; x: number; y: number; width: number; height: number }

/**
 * @param visible id các unit cần vẽ (đã lọc theo chế độ/nhánh/thu gọn)
 * Trả về toạ độ góc trên-trái của từng unit (đúng kiểu React Flow cần).
 */
export function layoutUnits(
  graph: FamilyGraph,
  visible: Set<string>,
  dir: Direction,
  showSpouses: boolean,
): Positioned[] {
  const g = new dagre.graphlib.Graph()
  g.setGraph({
    rankdir: dir,
    nodesep: dir === 'TB' ? 28 : 14,
    ranksep: dir === 'TB' ? 64 : 90,
    marginx: 20,
    marginy: 20,
  })
  g.setDefaultEdgeLabel(() => ({}))

  // Thêm node theo thứ tự duyệt cây (cha trước, anh trước em) để dagre giữ thứ tự anh/chị/em.
  const order: string[] = []
  const added = new Set<string>()
  const walk = (id: string) => {
    if (!visible.has(id) || added.has(id)) return
    added.add(id)
    order.push(id)
    for (const c of graph.units.get(id)!.childUnitIds) walk(c)
  }
  for (const r of graph.rootUnitIds) walk(r)
  // Unit hiển thị nhưng không tới được từ gốc (phòng dữ liệu lạ): thêm nốt.
  for (const id of visible) walk(id)

  for (const id of order) {
    const unit = graph.units.get(id)!
    g.setNode(id, unitSize(unit, dir, showSpouses))
  }
  for (const id of order) {
    for (const c of graph.units.get(id)!.childUnitIds) if (visible.has(c)) g.setEdge(id, c)
  }

  // Tắt bước "tối ưu thứ tự" của dagre: nó đảo anh/chị/em để giảm đường cắt nhau,
  // nhưng cây gia phả vốn không có đường cắt; giữ đúng thứ tự thêm node (đã sắp theo thứ tự sinh).
  dagre.layout(g, { disableOptimalOrderHeuristic: true })

  return order.map((id) => {
    const n = g.node(id)
    return { unit: graph.units.get(id)!, x: n.x - n.width / 2, y: n.y - n.height / 2, width: n.width, height: n.height }
  })
}

/** Tập unit hiển thị sau khi áp dụng: chế độ huyết thống, lọc nhánh, thu gọn. */
export function visibleUnits(
  graph: FamilyGraph,
  opts: { lineageOf?: Set<string> | null; branch?: Set<string> | null; collapsed: Set<string> },
): Set<string> {
  const out = new Set<string>()
  const allowed = (id: string) => (!opts.lineageOf || opts.lineageOf.has(id)) && (!opts.branch || opts.branch.has(id))
  const walk = (id: string) => {
    if (!allowed(id)) return
    out.add(id)
    if (opts.collapsed.has(id)) return
    for (const c of graph.units.get(id)!.childUnitIds) walk(c)
  }
  for (const r of graph.rootUnitIds) walk(r)
  return out
}
