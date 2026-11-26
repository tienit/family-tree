import { describe, expect, it } from 'vitest'
import { demoMarriages, demoMembers } from './demoData'
import { birthOrderLabel, formatPartialDate, gioText, lifeSpan, spouseLabel } from './format'
import {
  ancestorUnitIds,
  buildFamilyGraph,
  descendantUnitIds,
  generationStats,
  lineageUnitIds,
  listBranches,
  memberDescendantIds,
  normalizeVi,
  searchMembers,
  spousesOf,
  unassignedMemberIds,
  unitIdFor,
} from './model'

const g = buildFamilyGraph(demoMembers, demoMarriages)
const unit = (memberId: number) => g.units.get(unitIdFor(memberId))!
const spouseIds = (memberId: number) => unit(memberId).spouses.map((s) => s.member.id)

describe('buildFamilyGraph', () => {
  it('cặp thủy tổ: cụ bà gắn vào unit của cụ ông, chỉ có 1 gốc', () => {
    expect(g.rootUnitIds).toEqual(['u1'])
    expect(spouseIds(1)).toEqual([2])
    expect(g.units.has('u2')).toBe(false)
  })

  it('dâu gắn vào chồng, sắp theo vợ cả → vợ hai', () => {
    expect(spouseIds(3)).toEqual([6, 7])
  })

  it('rể gắn vào con gái trong họ', () => {
    expect(spouseIds(4)).toEqual([8])
    expect(g.unitOf.get(8)).toBe('u4')
  })

  it('vợ cũ và vợ sau đều gắn vào chồng', () => {
    expect(spouseIds(5)).toEqual([9, 10])
  })

  it('con nối về unit của cha, anh chị em theo thứ tự sinh', () => {
    expect(unit(1).childUnitIds).toEqual(['u3', 'u4', 'u5'])
    // Con của vợ cả và vợ hai đều thuộc unit ông Đức
    expect(unit(3).childUnitIds).toEqual(['u11', 'u12', 'u13'])
  })

  it('con của con gái (cha là rể) vẫn nối về unit người con gái', () => {
    expect(unit(14).parentUnitId).toBe('u4')
  })

  it('độ sâu tính từ gốc', () => {
    expect(unit(1).depth).toBe(0)
    expect(unit(11).depth).toBe(2)
    expect(unit(21).depth).toBe(4)
  })

  it('đời hiệu dụng: dâu/rể theo đời người phối ngẫu', () => {
    expect(g.generationOf.get(6)).toBe(2) // dâu ông Đức (lưu generation = 1)
    expect(g.generationOf.get(8)).toBe(2) // rể bà Hiền
    expect(g.generationOf.get(17)).toBe(3) // dâu ông An
    expect(g.generationOf.get(2)).toBe(1)
  })

  it('không có hôn nhân chéo trong dữ liệu mẫu', () => {
    expect(g.crossMarriages).toEqual([])
  })

  it('hai người cùng trong họ lấy nhau → 2 unit + 1 hôn nhân chéo', () => {
    const extra = buildFamilyGraph(demoMembers, [
      ...demoMarriages,
      { ...demoMarriages[0], id: 99, husband_id: 15, wife_id: 14 },
    ])
    expect(extra.crossMarriages).toHaveLength(1)
    expect(extra.units.has('u14')).toBe(true)
    expect(extra.units.has('u15')).toBe(true)
  })

  it('không treo khi dữ liệu có vòng lặp cha-con', () => {
    const broken = demoMembers.map((m) => (m.id === 1 ? { ...m, father_id: 21 } : m))
    const bg = buildFamilyGraph(broken, demoMarriages)
    expect(ancestorUnitIds(bg, 'u21').length).toBeLessThan(10)
  })
})

describe('lọc cây', () => {
  it('tổ tiên và hậu duệ', () => {
    expect(ancestorUnitIds(g, 'u18')).toEqual(['u11', 'u3', 'u1'])
    expect(new Set(descendantUnitIds(g, 'u11'))).toEqual(new Set(['u18', 'u19', 'u21']))
  })

  it('huyết thống của ông An: tổ tiên + bản thân + con cháu, không có nhánh chú/bác', () => {
    const ids = lineageUnitIds(g, 'u11')
    expect(ids).toEqual(new Set(['u1', 'u3', 'u11', 'u18', 'u19', 'u21']))
    expect(ids.has('u5')).toBe(false)
  })

  it('các nhánh = con của cụ tổ', () => {
    expect(listBranches(g).map((b) => b.label)).toEqual(['Nguyễn Văn Đức', 'Nguyễn Thị Hiền', 'Nguyễn Văn Tâm'])
  })
})

describe('quan hệ cho trang quản lý', () => {
  it('vợ/chồng: chủ unit thấy các vợ; dâu thấy chồng', () => {
    expect(spousesOf(g, 3).map((s) => s.member.id)).toEqual([6, 7])
    expect(spousesOf(g, 7).map((s) => s.member.id)).toEqual([3])
    expect(spousesOf(g, 12)).toEqual([])
  })
  it('con cháu theo cả cha lẫn mẹ', () => {
    expect([...memberDescendantIds(g.members.values(), 3)].sort((a, b) => a - b)).toEqual([11, 12, 13, 18, 19, 20, 21])
    expect([...memberDescendantIds(g.members.values(), 6)].sort((a, b) => a - b)).toEqual([11, 12, 18, 19, 21])
  })
  it('người chưa xếp nhánh', () => {
    expect(unassignedMemberIds(g).size).toBe(0)
    const extra = buildFamilyGraph([...demoMembers, { ...demoMembers[0], id: 99, full_name: 'Lẻ loi', father_id: null }], demoMarriages)
    expect([...unassignedMemberIds(extra)]).toEqual([99])
  })
})

describe('tìm kiếm', () => {
  it('bỏ dấu tiếng Việt, kể cả chữ đ', () => {
    expect(normalizeVi('  Nguyễn Văn ĐỨC ')).toBe('nguyen van duc')
  })
  it('tìm không dấu ra người có dấu', () => {
    expect(searchMembers(g, 'duc')).toEqual([3])
    expect(searchMembers(g, 'cụ phúc')).toEqual([1]) // theo tên thường gọi
    expect(searchMembers(g, '   ')).toEqual([])
  })
})

describe('thống kê theo đời', () => {
  it('đếm theo đời hiệu dụng', () => {
    const { overall, byGeneration } = generationStats(g)
    expect(overall.total).toBe(demoMembers.length)
    expect(byGeneration.map((s) => s.generation)).toEqual([1, 2, 3, 4, 5])
    const g2 = byGeneration.find((s) => s.generation === 2)!
    // Đức, Hiền, Tâm + Mai, Cúc, Bình, Thu, Hạnh
    expect(g2.total).toBe(8)
    expect(g2.male).toBe(3)
    expect(g2.female).toBe(5)
    expect(g2.deceased).toBe(1)
  })
})

describe('định dạng', () => {
  const byId = (id: number) => demoMembers.find((m) => m.id === id)!
  it('ngày thiếu', () => {
    expect(formatPartialDate(1920, null, null)).toBe('1920')
    expect(formatPartialDate(1920, 7, null)).toBe('07/1920')
    expect(formatPartialDate(1920, 7, 5)).toBe('05/07/1920')
    expect(formatPartialDate(null, null, null)).toBeNull()
  })
  it('năm sinh – năm mất', () => {
    expect(lifeSpan(byId(1), true)).toBe('1905 – 1978')
    expect(lifeSpan(byId(1), false)).toBe('1905')
    expect(lifeSpan(byId(4), true)).toBe('1934')
  })
  it('ngày giỗ', () => {
    expect(gioText(byId(1))).toBe('12/3 âm lịch')
    expect(gioText(byId(4))).toBeNull()
  })
  it('cách gọi vợ chồng', () => {
    const [m2, m3] = [demoMarriages[1], demoMarriages[2]]
    expect(spouseLabel(byId(6), m2, 2)).toBe('Chính thất')
    expect(spouseLabel(byId(7), m3, 2)).toBe('Vợ hai')
    expect(spouseLabel(byId(9), demoMarriages[4], 2)).toBe('Vợ cũ')
    expect(spouseLabel(byId(17), demoMarriages[6], 1)).toBe('Vợ')
    expect(spouseLabel(byId(8), demoMarriages[3], 0)).toBe('Chồng')
  })
  it('vai vế theo thứ tự sinh', () => {
    expect(birthOrderLabel(byId(3))).toBe('Trưởng nam')
    expect(birthOrderLabel(byId(14))).toBe('Trưởng nữ')
    expect(birthOrderLabel(byId(5))).toBe('Con thứ 3')
  })
})
