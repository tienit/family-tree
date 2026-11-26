import { describe, expect, it } from 'vitest'
import { demoMarriages, demoMembers } from './demoData'
import { layoutUnits, SIZE, unitSize, visibleUnits } from './layout'
import { buildFamilyGraph, lineageUnitIds, unitIdFor } from './model'

const g = buildFamilyGraph(demoMembers, demoMarriages)
const all = visibleUnits(g, { collapsed: new Set() })
const pos = (list: ReturnType<typeof layoutUnits>, memberId: number) => list.find((p) => p.unit.id === unitIdFor(memberId))!
const cx = (p: { x: number; width: number }) => p.x + p.width / 2
const cy = (p: { y: number; height: number }) => p.y + p.height / 2

describe('layout Dọc (TB)', () => {
  const list = layoutUnits(g, all, 'TB', true)

  it('vẽ đủ mọi unit', () => {
    expect(list).toHaveLength(g.units.size)
  })

  it('cha ở trên con', () => {
    expect(cy(pos(list, 1))).toBeLessThan(cy(pos(list, 3)))
    expect(cy(pos(list, 3))).toBeLessThan(cy(pos(list, 11)))
  })

  it('anh/chị/em xếp trái → phải theo thứ tự sinh', () => {
    expect(cx(pos(list, 3))).toBeLessThan(cx(pos(list, 4)))
    expect(cx(pos(list, 4))).toBeLessThan(cx(pos(list, 5)))
    expect(cx(pos(list, 11))).toBeLessThan(cx(pos(list, 12)))
    expect(cx(pos(list, 12))).toBeLessThan(cx(pos(list, 13)))
  })

  it('các thẻ không chồng lên nhau', () => {
    for (const a of list)
      for (const b of list) {
        if (a === b) continue
        const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
        expect(overlap, `${a.unit.primary.full_name} đè ${b.unit.primary.full_name}`).toBe(false)
      }
  })

  it('unit có 2 vợ rộng gấp 3 thẻ', () => {
    expect(pos(list, 3).width).toBe(3 * SIZE.card.width + 2 * SIZE.card.gap)
  })
})

describe('layout Mindmap (LR)', () => {
  const list = layoutUnits(g, all, 'LR', true)
  it('cha ở bên trái con', () => {
    expect(cx(pos(list, 1))).toBeLessThan(cx(pos(list, 3)))
  })
  it('ẩn phu thê thì thẻ thấp lại', () => {
    expect(unitSize(g.units.get('u3')!, 'LR', false).height).toBeLessThan(unitSize(g.units.get('u3')!, 'LR', true).height)
  })
})

describe('visibleUnits', () => {
  it('thu gọn một unit thì ẩn toàn bộ con cháu nhưng vẫn hiện chính nó', () => {
    const v = visibleUnits(g, { collapsed: new Set(['u3']) })
    expect(v.has('u3')).toBe(true)
    expect(v.has('u11')).toBe(false)
    expect(v.has('u21')).toBe(false)
    expect(v.has('u5')).toBe(true)
  })
  it('chế độ huyết thống chỉ giữ dòng trực hệ', () => {
    const v = visibleUnits(g, { lineageOf: lineageUnitIds(g, 'u11'), collapsed: new Set() })
    expect([...v].sort()).toEqual(['u1', 'u11', 'u18', 'u19', 'u21', 'u3'].sort())
  })
})
