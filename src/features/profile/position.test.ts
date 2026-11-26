import { describe, expect, it } from 'vitest'
import { demoMarriages, demoMembers } from '../tree/demoData'
import { buildFamilyGraph } from '../tree/model'
import { describePosition } from './position'

const graph = buildFamilyGraph(demoMembers, demoMarriages)
const names = (list: { full_name: string }[]) => list.map((m) => m.full_name)

describe('describePosition', () => {
  it('không có người hoặc người đã bị xóa → null', () => {
    expect(describePosition(graph, null)).toBeNull()
    expect(describePosition(graph, 9999)).toBeNull()
  })

  it('người trong họ: cha mẹ, anh chị em, vợ, con, dòng tổ tiên', () => {
    const p = describePosition(graph, 11)! // Nguyễn Văn An
    expect(p.generation).toBe(3)
    expect(p.father?.full_name).toBe('Nguyễn Văn Đức')
    expect(p.mother?.full_name).toBe('Lê Thị Mai')
    expect(names(p.siblings)).toEqual(['Nguyễn Thị Bích', 'Nguyễn Văn Cường']) // gồm anh em cùng cha khác mẹ
    expect(names(p.spouses.map((s) => s.member))).toEqual(['Trịnh Thị Hoa'])
    expect(names(p.children)).toEqual(['Nguyễn Minh Khôi', 'Nguyễn Thu Lan'])
    expect(p.descendantCount).toBe(3) // 2 con + 1 cháu
    expect(p.lineage.map((m) => m.id)).toEqual([1, 3]) // cụ tổ → cha
  })

  it('dòng tổ tiên đi từ cụ tổ xuống tới cha', () => {
    const p = describePosition(graph, 18)! // Nguyễn Minh Khôi
    expect(p.lineage.map((m) => m.id)).toEqual([1, 3, 11])
  })

  it('dâu/rể lấy đời theo người phối ngẫu và không có tổ tiên trong cây', () => {
    const p = describePosition(graph, 17)! // Trịnh Thị Hoa, vợ ông An (đời 3)
    expect(p.generation).toBe(3)
    expect(p.lineage).toEqual([])
    expect(names(p.spouses.map((s) => s.member))).toEqual(['Nguyễn Văn An'])
  })

  it('có nhiều vợ thì giữ đúng thứ tự cưới', () => {
    const p = describePosition(graph, 3)! // ông Đức
    expect(names(p.spouses.map((s) => s.member))).toEqual(['Lê Thị Mai', 'Phạm Thị Cúc'])
  })
})
