import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { memo } from 'react'
import { Icon } from '../../components/ui/Icon'
import type { Marriage, Member } from '../../types/db'
import { Avatar } from './Avatar'
import { birthOrderLabel, lifeSpan, spouseLabel } from './format'
import { SIZE, type Direction } from './layout'
import type { Unit } from './model'

export type UnitNodeData = {
  unit: Unit
  dir: Direction
  showSpouses: boolean
  showDeath: boolean
  generation: number
  selfMemberId: number | null
  hits: ReadonlySet<number>
  /** Unit nằm trên đường từ gốc tới "bạn" → tô đậm */
  onSelfPath: boolean
  hasChildren: boolean
  collapsed: boolean
  hiddenCount: number
  onPersonClick: (memberId: number) => void
  onToggleCollapse: (unitId: string) => void
}
export type UnitNodeType = Node<UnitNodeData, 'unit'>

type PersonProps = {
  member: Member
  label: string | null
  isSelf: boolean
  isHit: boolean
  isEx: boolean
  showDeath: boolean
  onClick: () => void
}

/** Thẻ dọc: avatar tròn nhô lên, tên ở dưới (chế độ Dọc / Huyết thống). */
function VerticalCard({ member, label, isSelf, isHit, isEx, showDeath, onClick }: PersonProps) {
  const border = isSelf ? 'border-2 border-self' : isEx ? 'border border-ex' : 'border border-surface-container'
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Xem thông tin ${member.full_name}`}
      style={{ width: SIZE.card.width, height: SIZE.card.height }}
      className="nodrag group relative flex shrink-0 flex-col items-center text-left focus:outline-none"
    >
      <div className={`absolute left-1/2 top-0 z-10 -translate-x-1/2 rounded-full border-[3px] ${isSelf ? 'border-self' : isEx ? 'border-ex' : 'border-white'} bg-white shadow-sm`}>
        <Avatar member={member} size={52} />
        {member.is_deceased && (
          <span className="absolute -bottom-1 -left-3 rounded-full bg-self px-1.5 py-px font-label-sm text-[9px] text-white shadow-sm">
            Đã mất
          </span>
        )}
      </div>
      <div
        className={`mt-7 flex w-full flex-1 flex-col items-center rounded-lg px-2 pb-2 pt-9 text-center shadow-card transition group-hover:shadow-card-hover group-focus-visible:ring-2 group-focus-visible:ring-primary ${border} ${
          isEx ? 'bg-ex text-white' : 'bg-surface-container-lowest text-on-surface'
        } ${isHit ? 'ring-4 ring-tertiary-container/70' : ''}`}
      >
        <p className="line-clamp-2 font-title-sm text-[13px] leading-4">{member.full_name}</p>
        <p className={`mt-0.5 font-body-sm text-[11px] ${isEx ? 'text-white/70' : 'text-on-surface-variant'}`}>
          {lifeSpan(member, showDeath) ?? ' '}
        </p>
        {label && (
          <p className={`mt-auto font-label-sm text-label-sm ${isEx ? 'text-white/80' : 'text-on-surface-variant'}`}>{label}</p>
        )}
      </div>
      {isSelf && (
        <span className="absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-self px-2 py-0.5 font-label-sm text-label-sm text-white shadow-sm">
          Đó là bạn :)
        </span>
      )}
    </button>
  )
}

function VerticalUnit({ data }: { data: UnitNodeData }) {
  const { unit } = data
  const spouses = data.showSpouses ? unit.spouses : []
  const wifeCount = unit.spouses.filter((s) => s.member.gender === 'female').length
  return (
    <div className="flex" style={{ gap: SIZE.card.gap }}>
      <VerticalCard
        member={unit.primary}
        label={birthOrderLabel(unit.primary)}
        isSelf={unit.primary.id === data.selfMemberId}
        isHit={data.hits.has(unit.primary.id)}
        isEx={false}
        showDeath={data.showDeath}
        onClick={() => data.onPersonClick(unit.primary.id)}
      />
      {spouses.map(({ member, marriage }) => (
        <div key={member.id} className="relative">
          <Icon
            name="favorite"
            filled
            className={`absolute -left-[13px] top-[78px] z-20 text-[14px] ${marriage.status === 'divorced' ? 'text-outline' : 'text-self'}`}
          />
          <VerticalCard
            member={member}
            label={spouseLabel(member, marriage, wifeCount)}
            isSelf={member.id === data.selfMemberId}
            isHit={data.hits.has(member.id)}
            isEx={marriage.status === 'divorced'}
            showDeath={data.showDeath}
            onClick={() => data.onPersonClick(member.id)}
          />
        </div>
      ))}
    </div>
  )
}

/** Thẻ ngang (Mindmap): người chính ở trên, vợ/chồng là các dòng bên dưới. */
function RowUnit({ data }: { data: UnitNodeData }) {
  const { unit } = data
  const p = unit.primary
  const isSelf = p.id === data.selfMemberId
  const wifeCount = unit.spouses.filter((s) => s.member.gender === 'female').length
  const sub = [birthOrderLabel(p), `Đời ${data.generation}`].filter(Boolean).join(' • ')
  const span = lifeSpan(p, data.showDeath)
  return (
    <div
      style={{ width: SIZE.row.width }}
      className={`relative rounded-xl bg-surface-container-lowest shadow-card transition hover:shadow-card-hover ${
        isSelf ? 'border-2 border-self ring-2 ring-self/20' : data.onSelfPath ? 'border-l-4 border-primary-container' : ''
      } ${data.hits.has(p.id) ? 'ring-4 ring-tertiary-container/70' : ''}`}
    >
      {isSelf && (
        <span className="absolute -top-2.5 right-3 flex items-center gap-1 rounded-full bg-self px-2.5 py-0.5 font-label-sm text-label-sm text-white shadow-sm">
          <Icon name="person" className="text-[12px]" /> Đó là bạn :)
        </span>
      )}
      <button
        type="button"
        onClick={() => data.onPersonClick(p.id)}
        className="nodrag flex w-full items-center gap-3 rounded-xl p-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        style={{ height: SIZE.row.baseHeight }}
      >
        <div className="relative">
          <Avatar member={p} size={44} />
          {p.is_deceased && (
            <span className="absolute -bottom-1 -right-1 rounded-full bg-self px-1 font-label-sm text-[9px] text-white shadow-sm">Mất</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-title-sm text-title-sm text-on-surface">{p.full_name}</p>
          <p className="truncate font-body-sm text-[11px] text-on-surface-variant">
            {sub}
            {span ? ` • ${span}` : ''}
          </p>
        </div>
      </button>
      {data.showSpouses &&
        unit.spouses.map(({ member, marriage }) => (
          <SpouseRow
            key={member.id}
            member={member}
            marriage={marriage}
            label={spouseLabel(member, marriage, wifeCount)}
            isHit={data.hits.has(member.id)}
            isSelf={member.id === data.selfMemberId}
            onClick={() => data.onPersonClick(member.id)}
          />
        ))}
    </div>
  )
}

function SpouseRow({
  member,
  marriage,
  label,
  isHit,
  isSelf,
  onClick,
}: {
  member: Member
  marriage: Marriage
  label: string
  isHit: boolean
  isSelf: boolean
  onClick: () => void
}) {
  const ex = marriage.status === 'divorced'
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ height: SIZE.row.spouseRow }}
      className={`nodrag flex w-full items-center justify-between gap-2 border-t border-surface-container px-3 text-left font-body-sm text-[12px] hover:bg-surface-container-low ${
        ex ? 'bg-ex text-white hover:bg-ex/90 last:rounded-b-xl' : 'text-on-surface-variant last:rounded-b-xl'
      } ${isHit ? 'bg-tertiary-fixed' : ''} ${isSelf ? 'font-bold text-self' : ''}`}
    >
      <span className="flex min-w-0 items-center gap-1">
        <Icon name="favorite" filled className={`text-[13px] ${ex ? 'text-white/60' : 'text-secondary'}`} />
        <span className="truncate">
          {member.full_name}
          {member.birth_year ? ` (${member.birth_year})` : ''}
        </span>
      </span>
      <span className={`shrink-0 font-label-sm text-label-sm ${ex ? 'text-white/70' : 'text-primary'}`}>{label}</span>
    </button>
  )
}

function CollapseToggle({ data }: { data: UnitNodeData }) {
  if (!data.hasChildren) return null
  const pos = data.dir === 'TB' ? 'left-1/2 -bottom-9 -translate-x-1/2' : '-right-9 top-1/2 -translate-y-1/2'
  return (
    <button
      type="button"
      onClick={() => data.onToggleCollapse(data.unit.id)}
      title={data.collapsed ? `Mở ${data.hiddenCount} người con cháu` : 'Thu gọn nhánh này'}
      className={`nodrag absolute z-20 flex h-6 min-w-6 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest px-1 font-label-sm text-label-sm text-on-surface-variant shadow-sm hover:bg-surface-container ${pos}`}
    >
      {data.collapsed ? `+${data.hiddenCount}` : <Icon name="remove" className="text-[14px]" />}
    </button>
  )
}

function UnitNodeImpl({ data }: NodeProps<UnitNodeType>) {
  const tb = data.dir === 'TB'
  return (
    <div className="relative">
      <Handle type="target" position={tb ? Position.Top : Position.Left} isConnectable={false} className="!pointer-events-none !opacity-0" />
      {tb ? <VerticalUnit data={data} /> : <RowUnit data={data} />}
      <Handle type="source" position={tb ? Position.Bottom : Position.Right} isConnectable={false} className="!pointer-events-none !opacity-0" />
      <CollapseToggle data={data} />
    </div>
  )
}

export const UnitNode = memo(UnitNodeImpl)
