import { useDraggable } from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import type { Member } from '../../types/db'
import { Avatar } from '../tree/Avatar'
import { lifeSpan } from '../tree/format'
import { normalizeVi, type FamilyGraph } from '../tree/model'
import { dragId, type DragData } from './dnd'

type Props = {
  graph: FamilyGraph
  unassigned: Set<number>
  focusId: number | null
  onFocus: (id: number) => void
  onEdit: (m: Member) => void
  onDelete: (m: Member) => void
}

type Filters = { q: string; gen: string; gender: string; life: string; onlyUnassigned: boolean }

/** Danh sách thành viên bên trái: lọc, bấm để chọn, kéo thẻ sang sơ đồ bên phải. */
export function MemberPool({ graph, unassigned, focusId, onFocus, onEdit, onDelete }: Props) {
  const [f, setF] = useState<Filters>({ q: '', gen: '', gender: '', life: '', onlyUnassigned: unassigned.size > 0 })
  const generations = useMemo(() => [...new Set(graph.generationOf.values())].sort((a, b) => a - b), [graph])

  const list = useMemo(() => {
    const q = normalizeVi(f.q)
    return [...graph.members.values()]
      .filter((m) => !f.onlyUnassigned || unassigned.has(m.id))
      .filter((m) => !q || normalizeVi(`${m.full_name} ${m.nickname ?? ''}`).includes(q))
      .filter((m) => !f.gen || graph.generationOf.get(m.id) === Number(f.gen))
      .filter((m) => !f.gender || m.gender === f.gender)
      .filter((m) => !f.life || (f.life === 'deceased') === m.is_deceased)
      .sort(
        (a, b) =>
          (graph.generationOf.get(a.id) ?? 0) - (graph.generationOf.get(b.id) ?? 0) || a.full_name.localeCompare(b.full_name, 'vi'),
      )
  }, [graph, unassigned, f])

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((prev) => ({ ...prev, [k]: v }))
  const selectCls =
    'w-full appearance-none rounded-lg border-0 bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-on-surface focus:ring-1 focus:ring-primary'

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-space-md shadow-sm">
      <div className="flex rounded-full bg-surface-container-high p-1" role="tablist">
        {[
          { v: true, label: `Chờ xếp nhánh (${unassigned.size})` },
          { v: false, label: `Tất cả (${graph.members.size})` },
        ].map((t) => (
          <button
            key={String(t.v)}
            type="button"
            role="tab"
            aria-selected={f.onlyUnassigned === t.v}
            onClick={() => set('onlyUnassigned', t.v)}
            className={`flex-1 rounded-full py-1.5 font-label-md text-label-md transition ${
              f.onlyUnassigned === t.v ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant/60" />
        <label htmlFor="pool-search" className="sr-only">
          Tìm thành viên
        </label>
        <input
          id="pool-search"
          type="search"
          value={f.q}
          onChange={(e) => set('q', e.target.value)}
          placeholder="Tìm tên, tên thường gọi..."
          className="w-full rounded-lg border-0 bg-surface-container-low py-2 pl-9 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-1 focus:ring-primary"
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <select aria-label="Lọc theo đời" value={f.gen} onChange={(e) => set('gen', e.target.value)} className={selectCls}>
          <option value="">Mọi đời</option>
          {generations.map((g) => (
            <option key={g} value={g}>
              Đời {g}
            </option>
          ))}
        </select>
        <select aria-label="Lọc theo giới tính" value={f.gender} onChange={(e) => set('gender', e.target.value)} className={selectCls}>
          <option value="">Nam & Nữ</option>
          <option value="male">Nam</option>
          <option value="female">Nữ</option>
        </select>
        <select aria-label="Lọc còn sống / đã mất" value={f.life} onChange={(e) => set('life', e.target.value)} className={selectCls}>
          <option value="">Còn & mất</option>
          <option value="alive">Còn sống</option>
          <option value="deceased">Đã mất</option>
        </select>
      </div>

      {f.onlyUnassigned && unassigned.size > 0 && (
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Người chưa có cha mẹ, vợ chồng hay con trong cây. Kéo thẻ sang ô thả bên phải để nối vào gia phả.
        </p>
      )}

      <ul className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto pr-1">
        {list.map((m) => (
          <PoolCard
            key={m.id}
            member={m}
            generation={graph.generationOf.get(m.id) ?? m.generation}
            active={m.id === focusId}
            onFocus={() => onFocus(m.id)}
            onEdit={() => onEdit(m)}
            onDelete={() => onDelete(m)}
          />
        ))}
        {!list.length && (
          <li className="rounded-lg bg-surface-container-low p-4 text-center font-body-sm text-body-sm text-on-surface-variant">
            {f.onlyUnassigned ? 'Mọi người đều đã được xếp vào cây.' : 'Không có ai khớp bộ lọc.'}
          </li>
        )}
      </ul>
    </section>
  )
}

function PoolCard({
  member,
  generation,
  active,
  onFocus,
  onEdit,
  onDelete,
}: {
  member: Member
  generation: number
  active: boolean
  onFocus: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId(member.id),
    data: { memberId: member.id } satisfies DragData,
  })
  const span = lifeSpan(member, true)
  return (
    <li
      className={`group flex items-center gap-2 rounded-lg p-2 shadow-sm transition ${
        active ? 'bg-primary-fixed/50 ring-2 ring-primary-container' : 'bg-surface-container-lowest hover:shadow-md'
      } ${isDragging ? 'opacity-40' : ''}`}
    >
      <button
        ref={setNodeRef}
        type="button"
        aria-label={`Kéo ${member.full_name}`}
        title="Kéo thả sang sơ đồ"
        className="cursor-grab touch-none rounded p-1 text-on-surface-variant/50 hover:text-primary active:cursor-grabbing"
        {...listeners}
        {...attributes}
      >
        <Icon name="drag_indicator" className="text-[20px]" />
      </button>
      <button type="button" onClick={onFocus} className="flex min-w-0 flex-1 items-center gap-3 text-left" title="Xem sơ đồ quanh người này">
        <Avatar member={member} size={40} />
        <span className="min-w-0">
          <span className="block truncate font-title-sm text-title-sm text-on-surface">{member.full_name}</span>
          <span className="mt-0.5 flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface-variant">
            <span className={`rounded px-1.5 font-label-sm text-label-sm ${member.gender === 'male' ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant' : 'bg-secondary-fixed text-on-secondary-fixed-variant'}`}>
              Đời {generation}
            </span>
            {span && <span className="truncate">{span}</span>}
            {member.is_deceased && <span className="text-self">• mất</span>}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 items-center opacity-80 transition group-hover:opacity-100">
        <button type="button" onClick={onEdit} title="Sửa thông tin" aria-label={`Sửa ${member.full_name}`} className="rounded-full p-1.5 text-on-surface-variant hover:bg-surface-container-high">
          <Icon name="edit" className="text-[16px]" />
        </button>
        <button type="button" onClick={onDelete} title="Xóa khỏi dòng họ" aria-label={`Xóa ${member.full_name}`} className="rounded-full p-1.5 text-error hover:bg-error-container">
          <Icon name="delete" className="text-[16px]" />
        </button>
      </div>
    </li>
  )
}
