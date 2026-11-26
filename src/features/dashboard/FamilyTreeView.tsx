import { useCallback, useMemo, useState } from 'react'
import { AvatarProvider } from '../tree/AvatarProvider'
import type { ViewMode } from '../tree/layout'
import { MemberDetailDrawer } from '../tree/MemberDetailDrawer'
import { buildFamilyGraph, generationStats } from '../tree/model'
import { TreeCanvas } from '../tree/TreeCanvas'
import type { FamilyData } from '../tree/useFamilyData'
import { GenerationStats } from './GenerationStats'

type Props = {
  data: FamilyData
  selfMemberId: number | null
  isAdmin: boolean
  searchQuery: string
  onClearSearch: () => void
  /** Admin bấm "Thêm thành viên" / "Sửa thông tin" */
  onAddMember?: () => void
  onEditMember?: (memberId: number) => void
}

const VIEW_MODES: ViewMode[] = ['vertical', 'lineage', 'mindmap']

/** Dashboard: thống kê theo Đời + cây gia phả + bảng chi tiết khi bấm vào một người. */
export function FamilyTreeView({ data, selfMemberId, isAdmin, searchQuery, onClearSearch, onAddMember, onEditMember }: Props) {
  const graph = useMemo(() => buildFamilyGraph(data.members, data.marriages), [data.members, data.marriages])
  const stats = useMemo(() => generationStats(graph), [graph])

  const defaultMode = VIEW_MODES.includes(data.settings.default_view as ViewMode) ? (data.settings.default_view as ViewMode) : 'vertical'
  const [mode, setMode] = useState<ViewMode>(defaultMode)
  const selfUnitId = selfMemberId != null ? (graph.unitOf.get(selfMemberId) ?? null) : null
  const [lineageFocus, setLineageFocus] = useState<string | null>(selfUnitId)
  const [selected, setSelected] = useState<number | null>(null)

  const onPersonClick = useCallback((id: number) => setSelected(id), [])
  const showLineage = (memberId: number) => {
    setLineageFocus(graph.unitOf.get(memberId) ?? null)
    setMode('lineage')
    setSelected(null)
  }

  return (
    <AvatarProvider members={data.members}>
    <div className="flex flex-col gap-6">
      <GenerationStats overall={stats.overall} byGeneration={stats.byGeneration} />
      <TreeCanvas
        graph={graph}
        familyName={data.settings.family_name}
        mode={mode}
        onModeChange={setMode}
        lineageFocus={lineageFocus ?? graph.rootUnitIds[0] ?? null}
        showDeath={data.settings.show_death_dates}
        autoCollapse={data.settings.auto_collapse}
        selfMemberId={selfMemberId}
        searchQuery={searchQuery}
        onClearSearch={onClearSearch}
        onPersonClick={onPersonClick}
        onAddMember={isAdmin ? onAddMember : undefined}
      />
      <MemberDetailDrawer
        graph={graph}
        memberId={selected}
        selfMemberId={selfMemberId}
        isAdmin={isAdmin}
        onClose={() => setSelected(null)}
        onSelect={setSelected}
        onShowLineage={showLineage}
        onEdit={onEditMember}
      />
    </div>
    </AvatarProvider>
  )
}
