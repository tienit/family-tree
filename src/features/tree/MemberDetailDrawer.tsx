import type { ReactNode } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Drawer'
import { Icon } from '../../components/ui/Icon'
import type { Member } from '../../types/db'
import { Avatar } from './Avatar'
import { birthOrderLabel, birthText, deathText, genderLabel, gioText, spouseLabel } from './format'
import { compareSiblings, type FamilyGraph } from './model'

type Props = {
  graph: FamilyGraph
  memberId: number | null
  selfMemberId: number | null
  isAdmin: boolean
  onClose: () => void
  onSelect: (memberId: number) => void
  onShowLineage: (memberId: number) => void
  onEdit?: (memberId: number) => void
}

/** Bảng thông tin chi tiết một người (chỉ xem). Bấm tên người thân để chuyển sang người đó. */
export function MemberDetailDrawer({ graph, memberId, selfMemberId, isAdmin, onClose, onSelect, onShowLineage, onEdit }: Props) {
  const m = memberId != null ? graph.members.get(memberId) : undefined

  return (
    <Drawer
      open={!!m}
      onClose={onClose}
      icon="person"
      title={m?.full_name ?? ''}
      subtitle={m ? `Đời ${graph.generationOf.get(m.id) ?? m.generation} • ${genderLabel(m.gender)}` : undefined}
      footer={
        m && (
          <>
            <Button variant="ghost" icon="lan" onClick={() => onShowLineage(m.id)}>
              Xem huyết thống
            </Button>
            {isAdmin && onEdit && (
              <Button variant="edit" icon="edit" onClick={() => onEdit(m.id)}>
                Sửa thông tin
              </Button>
            )}
          </>
        )
      }
    >
      {m && <Details graph={graph} m={m} selfMemberId={selfMemberId} onSelect={onSelect} />}
    </Drawer>
  )
}

function Details({ graph, m, selfMemberId, onSelect }: { graph: FamilyGraph; m: Member; selfMemberId: number | null; onSelect: (id: number) => void }) {
  const father = m.father_id != null ? graph.members.get(m.father_id) : undefined
  const mother = m.mother_id != null ? graph.members.get(m.mother_id) : undefined

  // Vợ/chồng: lấy từ unit của người này (nếu là chủ unit) hoặc người chủ unit (nếu là dâu/rể).
  const unit = graph.units.get(graph.unitOf.get(m.id) ?? '')
  const spouses =
    unit?.primary.id === m.id
      ? unit.spouses
      : unit
        ? [{ member: unit.primary, marriage: unit.spouses.find((s) => s.member.id === m.id)!.marriage }]
        : []
  const crossSpouses = graph.crossMarriages
    .filter((c) => c.marriage.husband_id === m.id || c.marriage.wife_id === m.id)
    .map((c) => {
      const otherId = c.marriage.husband_id === m.id ? c.marriage.wife_id : c.marriage.husband_id
      return { member: graph.members.get(otherId)!, marriage: c.marriage }
    })
  const allSpouses = [...spouses, ...crossSpouses]
  const wifeCount = allSpouses.filter((s) => s.member.gender === 'female').length

  const children = [...graph.members.values()]
    .filter((c) => c.father_id === m.id || c.mother_id === m.id)
    .sort(compareSiblings)

  const gio = gioText(m)
  const facts: Array<[string, ReactNode]> = [
    ['Tên thường gọi', m.nickname],
    ['Ngày sinh', birthText(m)],
    ['Vai vế', birthOrderLabel(m)],
    ['Ngày mất', m.is_deceased ? (deathText(m) ?? 'Không rõ') : null],
    ['Ngày giỗ', gio],
    ['Nơi an táng', m.burial_place],
    ['Nghề nghiệp', m.occupation],
  ]

  return (
    <>
      <div className="flex items-center gap-4 rounded-xl bg-surface-container-low p-4">
        <Avatar member={m} size={64} />
        <div className="flex flex-wrap gap-1.5">
          {m.id === selfMemberId && <Badge tone="danger">Đó là bạn :)</Badge>}
          {m.is_deceased ? <Badge tone="danger">Đã mất</Badge> : <Badge tone="success">Còn sống</Badge>}
          {unit && unit.primary.id !== m.id && <Badge tone="info">{m.gender === 'female' ? 'Dâu' : 'Rể'}</Badge>}
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {facts
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt className="font-label-md text-label-md text-on-surface-variant">{k}</dt>
              <dd className="font-body-md text-body-md text-on-surface">{v}</dd>
            </div>
          ))}
      </dl>

      {m.bio && (
        <section>
          <h4 className="mb-1 font-title-sm text-title-sm text-on-surface">Tiểu sử</h4>
          <p className="whitespace-pre-line font-body-md text-body-md text-on-surface-variant">{m.bio}</p>
        </section>
      )}

      <RelativeList title="Cha mẹ" icon="family_restroom" people={[father, mother].filter(Boolean) as Member[]} onSelect={onSelect} />
      <RelativeList
        title="Vợ / Chồng"
        icon="favorite"
        people={allSpouses.map((s) => s.member)}
        labels={allSpouses.map((s) => spouseLabel(s.member, s.marriage, wifeCount) + (s.marriage.married_year ? ` • cưới ${s.marriage.married_year}` : ''))}
        onSelect={onSelect}
      />
      <RelativeList
        title={`Con (${children.length})`}
        icon="child_care"
        people={children}
        labels={children.map((c) => {
          // Nhiều vợ: ghi rõ con của bà nào
          const mom = c.mother_id != null && c.father_id === m.id && wifeCount > 1 ? graph.members.get(c.mother_id) : undefined
          return [birthOrderLabel(c), mom ? `con bà ${mom.full_name}` : null].filter(Boolean).join(' • ')
        })}
        onSelect={onSelect}
      />
    </>
  )
}

function RelativeList({
  title,
  icon,
  people,
  labels,
  onSelect,
}: {
  title: string
  icon: string
  people: Member[]
  labels?: string[]
  onSelect: (id: number) => void
}) {
  if (!people.length) return null
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-1.5 font-title-sm text-title-sm text-on-surface">
        <Icon name={icon} className="text-[18px] text-primary" />
        {title}
      </h4>
      <ul className="flex flex-col gap-1">
        {people.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect(p.id)}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-surface-container-low"
            >
              <Avatar member={p} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-title-sm text-title-sm text-on-surface">{p.full_name}</span>
                {labels?.[i] && <span className="block truncate font-body-sm text-body-sm text-on-surface-variant">{labels[i]}</span>}
              </span>
              <Icon name="chevron_right" className="text-[18px] text-outline" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
