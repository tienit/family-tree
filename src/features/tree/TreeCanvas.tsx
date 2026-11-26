import {
  Background,
  BackgroundVariant,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useViewport,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { directionOf, layoutUnits, visibleUnits, type ViewMode } from './layout'
import {
  ancestorUnitIds,
  descendantUnitIds,
  lineageUnitIds,
  listBranches,
  searchMembers,
  type FamilyGraph,
} from './model'
import { UnitNode, type UnitNodeType } from './UnitNode'

const nodeTypes = { unit: UnitNode }

const VIEW_OPTIONS: { mode: ViewMode; label: string; icon: string }[] = [
  { mode: 'vertical', label: 'Truyền thống (Dọc)', icon: 'account_tree' },
  { mode: 'lineage', label: 'Huyết thống', icon: 'lan' },
  { mode: 'mindmap', label: 'Mindmap (Ngang)', icon: 'hub' },
]

const COLORS = {
  line: '#6d7b6d', // outline
  lineSoft: '#bccaba', // outline-variant
  selfPath: '#22b55a', // primary-container
  cross: '#604db7', // secondary
}

export type TreeCanvasProps = {
  graph: FamilyGraph
  familyName: string
  mode: ViewMode
  onModeChange: (mode: ViewMode) => void
  /** Unit trung tâm của chế độ Huyết thống */
  lineageFocus: string | null
  showDeath: boolean
  autoCollapse: boolean
  selfMemberId: number | null
  searchQuery: string
  onClearSearch: () => void
  onPersonClick: (memberId: number) => void
  /** Nút "Thêm thành viên" (chỉ admin) */
  onAddMember?: () => void
}

export function TreeCanvas(props: TreeCanvasProps) {
  return (
    <ReactFlowProvider>
      <TreeCanvasInner {...props} />
    </ReactFlowProvider>
  )
}

function TreeCanvasInner({
  graph,
  familyName,
  mode,
  onModeChange,
  lineageFocus,
  showDeath,
  autoCollapse,
  selfMemberId,
  searchQuery,
  onClearSearch,
  onPersonClick,
  onAddMember,
}: TreeCanvasProps) {
  const rf = useReactFlow()
  const containerRef = useRef<HTMLDivElement>(null)
  const [showSpouses, setShowSpouses] = useState(true)
  const [branch, setBranch] = useState<string>('')
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Thu gọn: mặc định mở hết; nếu bật "Tự thu gọn nhánh xa" thì chỉ mở 3 đời đầu.
  const [collapsed, setCollapsed] = useState<Set<string>>(() =>
    autoCollapse ? new Set([...graph.units.values()].filter((u) => u.depth === 2 && u.childUnitIds.length).map((u) => u.id)) : new Set(),
  )

  const dir = directionOf(mode)
  const selfUnitId = selfMemberId != null ? (graph.unitOf.get(selfMemberId) ?? null) : null
  const selfPath = useMemo(
    () => (selfUnitId ? new Set([selfUnitId, ...ancestorUnitIds(graph, selfUnitId)]) : new Set<string>()),
    [graph, selfUnitId],
  )
  const branches = useMemo(() => listBranches(graph), [graph])

  // --- Tìm kiếm (?q=...) ---
  const hits = useMemo(() => new Set(searchMembers(graph, searchQuery)), [graph, searchQuery])
  const hitUnitIds = useMemo(() => [...new Set([...hits].map((id) => graph.unitOf.get(id)!))], [graph, hits])

  // Có kết quả tìm kiếm: tạm mở các nhánh đang che người được tìm thấy và bỏ lọc nhánh
  // (tính trực tiếp, không sửa state, nên xóa tìm kiếm là trở lại như cũ).
  const effectiveCollapsed = useMemo(() => {
    if (!hitUnitIds.length) return collapsed
    const next = new Set(collapsed)
    for (const u of hitUnitIds) for (const a of ancestorUnitIds(graph, u)) next.delete(a)
    return next
  }, [graph, collapsed, hitUnitIds])
  const effectiveBranch = hitUnitIds.length ? '' : branch

  // --- Tập unit hiển thị ---
  const lineageSet = useMemo(
    () => (mode === 'lineage' ? lineageUnitIds(graph, lineageFocus ?? graph.rootUnitIds[0]) : null),
    [graph, mode, lineageFocus],
  )
  const branchSet = useMemo(() => {
    if (!effectiveBranch || !graph.units.has(effectiveBranch)) return null
    return new Set([effectiveBranch, ...ancestorUnitIds(graph, effectiveBranch), ...descendantUnitIds(graph, effectiveBranch)])
  }, [graph, effectiveBranch])
  const visible = useMemo(
    () => visibleUnits(graph, { lineageOf: lineageSet, branch: branchSet, collapsed: effectiveCollapsed }),
    [graph, lineageSet, branchSet, effectiveCollapsed],
  )

  const onToggleCollapse = useCallback((unitId: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(unitId)) next.delete(unitId)
      else next.add(unitId)
      return next
    })
  }, [])

  // --- Node + edge cho React Flow ---
  const { nodes, edges } = useMemo(() => {
    const positioned = layoutUnits(graph, visible, dir, showSpouses)
    const nodes: UnitNodeType[] = positioned.map((p) => ({
      id: p.unit.id,
      type: 'unit',
      position: { x: p.x, y: p.y },
      width: p.width,
      height: p.height,
      draggable: false,
      connectable: false,
      // React Flow tắt sự kiện chuột trên node không kéo/chọn được → các nút trong thẻ không bấm được.
      // Bật lại để bấm vào người mở bảng chi tiết, bấm +/− để thu gọn nhánh.
      style: { pointerEvents: 'all' },
      data: {
        unit: p.unit,
        dir,
        showSpouses,
        showDeath,
        generation: p.unit.primary.generation,
        selfMemberId,
        hits,
        onSelfPath: selfPath.has(p.unit.id),
        hasChildren: p.unit.childUnitIds.length > 0,
        collapsed: effectiveCollapsed.has(p.unit.id),
        hiddenCount: effectiveCollapsed.has(p.unit.id) ? descendantUnitIds(graph, p.unit.id).length : 0,
        onPersonClick,
        onToggleCollapse,
      },
    }))

    const edges: Edge[] = []
    for (const p of positioned) {
      const parent = p.unit.parentUnitId
      if (!parent || !visible.has(parent)) continue
      const onPath = selfPath.has(parent) && selfPath.has(p.unit.id)
      edges.push({
        id: `${parent}-${p.unit.id}`,
        source: parent,
        target: p.unit.id,
        type: dir === 'TB' ? 'smoothstep' : 'default',
        selectable: false,
        style: {
          stroke: onPath ? COLORS.selfPath : dir === 'TB' ? COLORS.line : COLORS.lineSoft,
          strokeWidth: onPath ? 3 : dir === 'TB' ? 1.5 : 2,
        },
      })
    }
    // Vợ chồng đều là người trong họ: đường nét đứt màu tím.
    if (showSpouses) {
      for (const c of graph.crossMarriages) {
        if (!visible.has(c.husbandUnitId) || !visible.has(c.wifeUnitId)) continue
        edges.push({
          id: `m-${c.marriage.id}`,
          source: c.husbandUnitId,
          target: c.wifeUnitId,
          type: 'straight',
          selectable: false,
          style: { stroke: COLORS.cross, strokeWidth: 1.5, strokeDasharray: '6 4' },
        })
      }
    }
    return { nodes, edges }
  }, [graph, visible, dir, showSpouses, showDeath, selfMemberId, hits, selfPath, effectiveCollapsed, onPersonClick, onToggleCollapse])

  // Căn lại khung nhìn khi đổi chế độ / lọc / tìm kiếm.
  const layoutKey = `${mode}|${effectiveBranch}|${showSpouses}|${lineageFocus}|${visible.size}`
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (hitUnitIds.length) rf.fitView({ nodes: hitUnitIds.map((id) => ({ id })), padding: 0.4, duration: 400, maxZoom: 1.2 })
      else rf.fitView({ padding: 0.15, duration: 300 })
    }, 30)
    return () => window.clearTimeout(t)
  }, [layoutKey, hitUnitIds, rf])

  // --- Toàn màn hình ---
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void containerRef.current?.requestFullscreen().catch(() => {})
  }

  const modeLabel = VIEW_OPTIONS.find((v) => v.mode === mode)!.label
  const lineageName = mode === 'lineage' && lineageFocus ? graph.units.get(lineageFocus)?.primary.full_name : null

  return (
    <div className="flex flex-col gap-4">
      {/* Thanh công cụ */}
      <div className="flex flex-col justify-between gap-3 rounded-xl bg-surface-container-lowest p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="flex items-center overflow-x-auto rounded-full bg-surface-container-low p-1" role="radiogroup" aria-label="Kiểu xem cây">
          {VIEW_OPTIONS.map((v) => (
            <button
              key={v.mode}
              type="button"
              role="radio"
              aria-checked={mode === v.mode}
              onClick={() => onModeChange(v.mode)}
              className={`flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 font-label-md text-label-md transition ${
                mode === v.mode ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icon name={v.icon} className="text-[16px]" />
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {branches.length > 1 && mode !== 'lineage' && (
            <div className="relative">
              <label htmlFor="branch-filter" className="sr-only">
                Lọc theo nhánh
              </label>
              <select
                id="branch-filter"
                value={effectiveBranch}
                onChange={(e) => setBranch(e.target.value)}
                className="cursor-pointer appearance-none rounded-full border-0 bg-surface-container-low py-1.5 pl-3 pr-8 font-label-md text-label-md text-on-surface focus:ring-1 focus:ring-primary"
              >
                <option value="">Tất cả các nhánh</option>
                {branches.map((b) => (
                  <option key={b.unitId} value={b.unitId}>
                    Nhánh {b.label}
                  </option>
                ))}
              </select>
              <Icon name="expand_more" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[16px] text-on-surface-variant" />
            </div>
          )}

          <label className="flex cursor-pointer select-none items-center gap-2 rounded-full bg-surface-container-low px-3 py-1.5">
            <input
              type="checkbox"
              checked={showSpouses}
              onChange={(e) => setShowSpouses(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded text-primary-container focus:ring-0"
            />
            <span className="font-label-md text-label-md text-on-surface">Hiển thị phu thê</span>
          </label>

          <ZoomControls onFit={() => rf.fitView({ padding: 0.15, duration: 300 })} />

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="rounded-full bg-surface-container-low p-2 text-on-surface transition hover:bg-surface-container"
          >
            <Icon name={isFullscreen ? 'fullscreen_exit' : 'fullscreen'} className="text-[18px]" />
          </button>
        </div>
      </div>

      {/* Khung cây */}
      <div
        ref={containerRef}
        className={`relative w-full select-none overflow-hidden bg-surface-container-low shadow-inner ${
          isFullscreen ? 'h-screen' : 'h-[70vh] min-h-[480px] rounded-2xl'
        }`}
      >
        <div className="absolute left-4 top-4 z-10 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-surface-container-lowest/90 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-primary" />
          <span className="truncate font-title-sm text-title-sm text-on-surface">
            {familyName}
            {lineageName ? ` • Huyết thống của ${lineageName}` : ''}
          </span>
          <span className="hidden rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant sm:inline">
            {modeLabel}
          </span>
        </div>

        {searchQuery.trim() && (
          <div className="absolute right-4 top-4 z-10 flex items-center gap-2 rounded-full bg-tertiary-fixed px-3 py-1.5 font-label-md text-label-md text-on-tertiary-fixed shadow-sm">
            <Icon name="search" className="text-[16px]" />
            {hits.size ? `Tìm thấy ${hits.size} người khớp "${searchQuery}"` : `Không tìm thấy "${searchQuery}"`}
            <button type="button" onClick={onClearSearch} aria-label="Xóa tìm kiếm" className="rounded-full hover:bg-white/50">
              <Icon name="close" className="text-[16px]" />
            </button>
          </div>
        )}

        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.1}
          maxZoom={2}
          zoomOnDoubleClick={false}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#d8dadb" />
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            className="!hidden !rounded-xl !shadow-md md:!block"
            nodeColor={(n) => (selfPath.has(n.id) ? COLORS.selfPath : '#bccaba')}
            nodeStrokeWidth={0}
            maskColor="rgba(242, 244, 245, 0.7)"
          />
        </ReactFlow>

        {onAddMember && (
          <div className="absolute bottom-4 left-4 z-10">
            <button
              type="button"
              onClick={onAddMember}
              className="flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-3.5 py-1.5 font-label-md text-label-md text-on-surface shadow-sm transition hover:bg-surface-container"
            >
              <Icon name="person_add" className="text-[16px] text-primary" />
              Thêm thành viên
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function ZoomControls({ onFit }: { onFit: () => void }) {
  const rf = useReactFlow()
  const { zoom } = useViewport()
  const btn =
    'flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface'
  return (
    <div className="flex items-center rounded-full bg-surface-container-low px-1 py-0.5">
      <button type="button" className={btn} onClick={() => rf.zoomOut({ duration: 200 })} aria-label="Thu nhỏ">
        <Icon name="remove" className="text-[16px]" />
      </button>
      <span className="min-w-[44px] px-1 text-center font-label-md text-label-md text-on-surface">{Math.round(zoom * 100)}%</span>
      <button type="button" className={btn} onClick={() => rf.zoomIn({ duration: 200 })} aria-label="Phóng to">
        <Icon name="add" className="text-[16px]" />
      </button>
      <button type="button" className={`${btn} ml-0.5`} onClick={onFit} title="Vừa khung" aria-label="Vừa khung">
        <Icon name="fit_screen" className="text-[16px]" />
      </button>
    </div>
  )
}
