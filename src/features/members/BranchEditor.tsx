import { useDroppable } from '@dnd-kit/core'
import type { ReactNode } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import type { Marriage, Member } from '../../types/db'
import { Avatar } from '../tree/Avatar'
import { birthOrderLabel, lifeSpan, spouseLabel } from '../tree/format'
import { compareSiblings, spousesOf, type FamilyGraph } from '../tree/model'
import type { DropData } from './dnd'

type Props = {
  graph: FamilyGraph
  focus: Member
  /** Đang kéo một người → hiện rõ các ô thả */
  dragging: boolean
  onFocus: (id: number) => void
  onEdit: (m: Member) => void
  onAddChild: (partnerId: number | null) => void
  onAddSpouse: () => void
  onUnlinkChild: (child: Member) => void
  onRemoveMarriage: (marriage: Marriage, spouse: Member) => void
  onToggleDivorce: (marriage: Marriage) => void
}

/** Sơ đồ quanh một người: cha mẹ ↑, người đó + vợ/chồng, các con ↓ (chia theo từng vợ/chồng). */
export function BranchEditor({ graph, focus, dragging, onFocus, onEdit, onAddChild, onAddSpouse, onUnlinkChild, onRemoveMarriage, onToggleDivorce }: Props) {
  const gen = (m: Member) => graph.generationOf.get(m.id) ?? m.generation
  const father = focus.father_id != null ? graph.members.get(focus.father_id) : undefined
  const mother = focus.mother_id != null ? graph.members.get(focus.mother_id) : undefined
  const spouses = spousesOf(graph, focus.id)
  const wifeCount = spouses.filter((s) => s.member.gender === 'female').length

  // Con chia nhóm theo cha/mẹ còn lại.
  const isMale = focus.gender === 'male'
  const children = [...graph.members.values()].filter((c) => c.father_id === focus.id || c.mother_id === focus.id).sort(compareSiblings)
  const otherParentOf = (c: Member) => (isMale ? c.mother_id : c.father_id)
  const groups: Array<{ partner: Member | null; kids: Member[] }> = spouses.map((s) => ({
    partner: s.member,
    kids: children.filter((c) => otherParentOf(c) === s.member.id),
  }))
  const grouped = new Set(groups.flatMap((g) => g.kids.map((k) => k.id)))
  // Con chưa rõ cha/mẹ còn lại, hoặc với người chưa ghi nhận là vợ/chồng
  const keyOf = (p: Member | null) => (p ? p.id : 'none')
  for (const c of children) {
    if (grouped.has(c.id)) continue
    const other = otherParentOf(c)
    const partner = other != null ? (graph.members.get(other) ?? null) : null
    let group = groups.find((g) => keyOf(g.partner) === keyOf(partner))
    if (!group) groups.push((group = { partner, kids: [] }))
    group.kids.push(c)
  }
  if (!groups.some((g) => g.partner === null)) groups.push({ partner: null, kids: [] })

  const partnerWord = isMale ? 'bà' : 'ông'

  return (
    <section className="flex min-h-[520px] flex-col gap-6 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="h-3 w-3 animate-pulse rounded-full bg-primary" />
        <h3 className="font-title-md text-title-md text-on-surface">Sơ đồ quanh {focus.full_name}</h3>
        <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant">Đời {gen(focus)}</span>
      </div>

      {/* Cha mẹ */}
      <div className="flex flex-col items-center gap-2">
        <p className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">Cha mẹ</p>
        {father || mother ? (
          <div className="flex flex-wrap justify-center gap-3">
            {[father, mother].filter(Boolean).map((p) => (
              <PersonChip key={p!.id} member={p!} sub={`Đời ${gen(p!)}`} onClick={() => onFocus(p!.id)} />
            ))}
          </div>
        ) : (
          <p className="font-body-sm text-body-sm text-on-surface-variant">Chưa có (người gốc). Kéo người này vào ô "Thả con" của cha/mẹ để nối lên trên.</p>
        )}
        <Icon name="south" className="text-[20px] text-outline" />
      </div>

      {/* Người đang chọn + vợ/chồng */}
      <div className="flex flex-wrap items-stretch justify-center gap-4">
        <div className="relative flex w-64 items-center gap-3 rounded-xl border-2 border-primary-container bg-surface-container-lowest p-3 shadow-md">
          <Avatar member={focus} size={52} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-title-sm text-title-sm text-on-surface">{focus.full_name}</p>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {[birthOrderLabel(focus), lifeSpan(focus, true)].filter(Boolean).join(' • ') || `Đời ${gen(focus)}`}
            </p>
          </div>
          <button type="button" onClick={() => onEdit(focus)} title="Sửa thông tin" aria-label={`Sửa ${focus.full_name}`} className="rounded-full p-1.5 text-tertiary hover:bg-tertiary-fixed">
            <Icon name="edit" className="text-[18px]" />
          </button>
        </div>

        {spouses.map(({ member: s, marriage }) => (
          <div
            key={marriage.id}
            className={`flex w-64 items-center gap-3 rounded-xl p-3 shadow-sm ${marriage.status === 'divorced' ? 'bg-ex text-white' : 'bg-surface-container-low'}`}
          >
            <Icon name="favorite" filled className={`text-[16px] ${marriage.status === 'divorced' ? 'text-white/50' : 'text-self'}`} />
            <button type="button" onClick={() => onFocus(s.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left" title="Xem sơ đồ quanh người này">
              <Avatar member={s} size={40} />
              <span className="min-w-0">
                <span className="block truncate font-title-sm text-title-sm">{s.full_name}</span>
                <span className={`font-label-sm text-label-sm ${marriage.status === 'divorced' ? 'text-white/70' : 'text-primary'}`}>
                  {spouseLabel(s, marriage, wifeCount)}
                </span>
              </span>
            </button>
            <div className="flex flex-col">
              <button
                type="button"
                onClick={() => onToggleDivorce(marriage)}
                title={marriage.status === 'divorced' ? 'Đánh dấu đang là vợ chồng' : 'Đánh dấu đã ly hôn'}
                aria-label={marriage.status === 'divorced' ? 'Đánh dấu đang là vợ chồng' : 'Đánh dấu đã ly hôn'}
                className="rounded-full p-1 opacity-70 hover:bg-black/10 hover:opacity-100"
              >
                <Icon name={marriage.status === 'divorced' ? 'favorite' : 'heart_broken'} className="text-[16px]" />
              </button>
              <button
                type="button"
                onClick={() => onRemoveMarriage(marriage, s)}
                title="Gỡ quan hệ vợ chồng"
                aria-label="Gỡ quan hệ vợ chồng"
                className="rounded-full p-1 opacity-70 hover:bg-black/10 hover:opacity-100"
              >
                <Icon name="link_off" className="text-[16px]" />
              </button>
            </div>
          </div>
        ))}

        <DropZone id="drop-spouse" data={{ kind: 'spouse' }} dragging={dragging} className="w-64">
          <Icon name="favorite" className="text-[20px]" />
          <span className="font-label-md text-label-md">+ Thả vợ/chồng vào đây</span>
          <button type="button" onClick={onAddSpouse} className="font-label-sm text-label-sm text-primary underline-offset-2 hover:underline">
            hoặc thêm {isMale ? 'vợ' : 'chồng'} mới
          </button>
        </DropZone>
      </div>

      {/* Các con */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-center">
          <Icon name="south" className="text-[20px] text-outline" />
        </div>
        {groups.map((g) => (
          <div key={g.partner?.id ?? 'none'} className="rounded-xl bg-surface-container-low/60 p-3">
            <p className="mb-2 font-title-sm text-title-sm text-on-surface">
              {g.partner ? `Con với ${partnerWord} ${g.partner.full_name}` : spouses.length ? `Con chưa rõ ${isMale ? 'mẹ' : 'cha'}` : 'Các con'}
              <span className="ml-2 font-body-sm text-body-sm text-on-surface-variant">({g.kids.length})</span>
            </p>
            <div className="flex flex-wrap gap-3">
              {g.kids.map((c) => (
                <div key={c.id} className="flex w-56 items-center gap-2 rounded-lg bg-surface-container-lowest p-2 shadow-sm">
                  <button type="button" onClick={() => onFocus(c.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left" title="Xem sơ đồ quanh người này">
                    <Avatar member={c} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate font-title-sm text-title-sm text-on-surface">{c.full_name}</span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">{birthOrderLabel(c) ?? (c.birth_year ? `Sinh ${c.birth_year}` : '')}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUnlinkChild(c)}
                    title="Gỡ khỏi cha mẹ (đưa về Chờ xếp nhánh)"
                    aria-label={`Gỡ ${c.full_name} khỏi cha mẹ`}
                    className="rounded-full p-1 text-on-surface-variant hover:bg-surface-container-high"
                  >
                    <Icon name="link_off" className="text-[16px]" />
                  </button>
                </div>
              ))}
              <DropZone id={`drop-child-${g.partner?.id ?? 'none'}`} data={{ kind: 'child', partnerId: g.partner?.id ?? null }} dragging={dragging} className="w-56">
                <Icon name="child_care" className="text-[20px]" />
                <span className="font-label-md text-label-md">+ Thả con vào đây</span>
                <button type="button" onClick={() => onAddChild(g.partner?.id ?? null)} className="font-label-sm text-label-sm text-primary underline-offset-2 hover:underline">
                  hoặc thêm con mới
                </button>
              </DropZone>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function PersonChip({ member, sub, onClick }: { member: Member; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-full bg-surface-container-low py-1 pl-1 pr-3 shadow-sm hover:bg-surface-container" title="Xem sơ đồ quanh người này">
      <Avatar member={member} size={32} />
      <span className="text-left">
        <span className="block font-title-sm text-title-sm text-on-surface">{member.full_name}</span>
        <span className="block font-label-sm text-label-sm text-on-surface-variant">{sub}</span>
      </span>
      {member.is_deceased && <Badge tone="danger">Đã mất</Badge>}
    </button>
  )
}

function DropZone({ id, data, dragging, className = '', children }: { id: string; data: DropData; dragging: boolean; className?: string; children: ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id, data })
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed p-3 text-center transition ${
        isOver
          ? 'scale-[1.02] border-primary-container bg-primary-fixed/60 text-primary'
          : dragging
            ? 'border-primary-container/70 bg-primary-fixed/20 text-primary'
            : 'border-outline-variant text-on-surface-variant'
      } ${className}`}
    >
      {children}
    </div>
  )
}
