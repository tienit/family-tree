import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Icon } from '../../components/ui/Icon'
import { useToast } from '../../components/ui/Toast'
import { dbErrorMessage } from '../../lib/dbErrors'
import type { Marriage, Member } from '../../types/db'
import { Avatar } from '../tree/Avatar'
import { AvatarProvider } from '../tree/AvatarProvider'
import { buildFamilyGraph, memberDescendantIds, spousesOf, unassignedMemberIds, type FamilyGraph } from '../tree/model'
import { useFamilyData, type FamilyData } from '../tree/useFamilyData'
import { useMemberMutations } from './api'
import { BranchEditor } from './BranchEditor'
import type { DragData, DropData } from './dnd'
import { MemberFormDrawer, type MemberFormState } from './MemberFormDrawer'
import { MemberPool } from './MemberPool'

type LocalForm = NonNullable<MemberFormState> & { linkSpouseTo?: Member }

type Confirm = { title: string; body: ReactNode; confirmLabel: string; danger?: boolean; run: () => Promise<void> } | null

export default function MembersPage() {
  const { data, isPending, error, refetch } = useFamilyData()
  if (isPending) return <div className="h-[70vh] animate-pulse rounded-xl bg-surface-container" role="status" aria-label="Đang tải" />
  if (error)
    return (
      <div className="rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-card">
        <p className="font-title-md text-title-md">Không tải được danh sách thành viên</p>
        <Button className="mt-4" icon="refresh" onClick={() => refetch()}>
          Thử lại
        </Button>
      </div>
    )
  return (
    <AvatarProvider members={data.members}>
      <MembersWorkspace data={data} />
    </AvatarProvider>
  )
}

export function MembersWorkspace({ data }: { data: FamilyData }) {
  const toast = useToast()
  const m = useMemberMutations()
  const [params, setParams] = useSearchParams()
  const graph = useMemo(() => buildFamilyGraph(data.members, data.marriages), [data])
  const unassigned = useMemo(() => unassignedMemberIds(graph), [graph])

  // --- Người đang chọn (?focus=id), mặc định là cụ tổ đầu tiên ---
  const focusParam = Number(params.get('focus') ?? params.get('edit'))
  const defaultFocus = graph.units.get(graph.rootUnitIds[0] ?? '')?.primary.id ?? data.members[0]?.id ?? null
  const focusId = graph.members.has(focusParam) ? focusParam : defaultFocus
  const focus = focusId != null ? graph.members.get(focusId)! : null
  const setFocus = (id: number) => {
    setParams({ focus: String(id) }, { replace: true })
    // Màn hình nhỏ: sơ đồ nằm dưới danh sách → cuộn xuống để thấy ngay người vừa chọn.
    if (window.matchMedia('(max-width: 1023px)').matches)
      requestAnimationFrame(() => document.getElementById('branch-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  // --- Form thêm / sửa (?edit=id mở sẵn form sửa, dùng khi bấm "Sửa thông tin" ở trang cây) ---
  const [localForm, setLocalForm] = useState<LocalForm | null>(null)
  const editParam = Number(params.get('edit'))
  const formState: MemberFormState =
    localForm ?? (graph.members.has(editParam) ? { mode: 'edit', member: graph.members.get(editParam)! } : null)
  const closeForm = () => {
    setLocalForm(null)
    if (params.has('edit') && focusId != null) setParams({ focus: String(focusId) }, { replace: true })
  }

  // --- Hộp xác nhận ---
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [busy, setBusy] = useState(false)
  const runConfirm = async () => {
    if (!confirm) return
    setBusy(true)
    try {
      await confirm.run()
      setConfirm(null)
    } catch (e) {
      toast(dbErrorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }
  const attempt = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn()
      toast(ok)
    } catch (e) {
      toast(dbErrorMessage(e), 'error')
    }
  }

  // --- Các thao tác ---
  const askDelete = (member: Member) => {
    const kids = data.members.filter((c) => c.father_id === member.id || c.mother_id === member.id).length
    const spouses = spousesOf(graph, member.id).length
    setLocalForm(null)
    setConfirm({
      title: `Xóa ${member.full_name}?`,
      danger: true,
      confirmLabel: 'Xóa vĩnh viễn',
      body: (
        <>
          <p>Thông tin và ảnh của người này sẽ bị xóa, không thể hoàn tác.</p>
          {kids > 0 && <p className="mt-1">{kids} người con sẽ mất liên kết cha/mẹ này (có thể chuyển về "Chờ xếp nhánh").</p>}
          {spouses > 0 && <p className="mt-1">{spouses} quan hệ vợ chồng sẽ bị xóa.</p>}
        </>
      ),
      run: async () => {
        await m.remove.mutateAsync(member)
        toast(`Đã xóa ${member.full_name}`)
        if (member.id === focusId) setParams({}, { replace: true })
      },
    })
  }

  const linkChild = (child: Member, parent: Member, partnerId: number | null) => {
    const fatherId = parent.gender === 'male' ? parent.id : partnerId
    const motherId = parent.gender === 'female' ? parent.id : partnerId
    const run = () => m.setParents.mutateAsync({ childId: child.id, fatherId, motherId })
    const hasOther = (child.father_id != null || child.mother_id != null) && (child.father_id !== fatherId || child.mother_id !== motherId)
    if (!hasOther) return attempt(run, `Đã thêm ${child.full_name} làm con của ${parent.full_name}`)
    const oldParents = [child.father_id, child.mother_id]
      .map((id) => (id != null ? graph.members.get(id)?.full_name : null))
      .filter(Boolean)
      .join(' & ')
    setConfirm({
      title: 'Đổi cha mẹ?',
      confirmLabel: 'Chuyển',
      body: (
        <p>
          {child.full_name} đang là con của <strong>{oldParents || 'người khác'}</strong>. Chuyển sang làm con của <strong>{parent.full_name}</strong>? Đời của người này và con cháu sẽ tự tính lại.
        </p>
      ),
      run: async () => {
        await run()
        toast(`Đã chuyển ${child.full_name} sang làm con của ${parent.full_name}`)
      },
    })
  }

  const linkSpouse = (a: Member, b: Member) => attempt(() => m.addMarriage.mutateAsync({ a, b, existing: data.marriages }), `Đã ghi nhận ${a.full_name} và ${b.full_name} là vợ chồng`)

  /** Kiểm tra trước khi ghi: trả về câu lỗi (hoặc null nếu hợp lệ). */
  const validateDrop = (dragged: Member, target: Member, drop: DropData, g: FamilyGraph): string | null => {
    if (dragged.id === target.id) return 'Không thể nối một người với chính họ.'
    const draggedDesc = memberDescendantIds(g.members.values(), dragged.id)
    if (drop.kind === 'spouse') {
      if (dragged.gender === target.gender) return 'Vợ chồng phải là một nam và một nữ.'
      if (spousesOf(g, target.id).some((s) => s.member.id === dragged.id)) return `${dragged.full_name} đã là vợ/chồng của ${target.full_name}.`
      if (draggedDesc.has(target.id) || memberDescendantIds(g.members.values(), target.id).has(dragged.id))
        return 'Không thể kết hôn với tổ tiên hoặc con cháu trực hệ.'
      return null
    }
    if (draggedDesc.has(target.id)) return `${dragged.full_name} là tổ tiên của ${target.full_name}, không thể làm con.`
    if (drop.partnerId === dragged.id) return 'Không thể vừa là cha/mẹ vừa là con.'
    return null
  }

  // --- Kéo thả ---
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  )
  const [dragging, setDragging] = useState<Member | null>(null)
  const onDragStart = (e: DragStartEvent) => setDragging(graph.members.get((e.active.data.current as DragData).memberId) ?? null)
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null)
    if (!e.over || !focus) return
    const dragged = graph.members.get((e.active.data.current as DragData).memberId)
    const drop = e.over.data.current as DropData
    if (!dragged) return
    const problem = validateDrop(dragged, focus, drop, graph)
    if (problem) return toast(problem, 'error')
    if (drop.kind === 'spouse') void linkSpouse(focus, dragged)
    else void linkChild(dragged, focus, drop.partnerId)
  }

  // --- Sau khi lưu form ---
  const onSaved = async (saved: Member) => {
    const link = localForm?.linkSpouseTo
    setLocalForm(null)
    if (link) await linkSpouse(link, saved)
    if (params.has('edit') || !focus) setFocus(saved.id)
  }

  const addChild = (partnerId: number | null) => {
    if (!focus) return
    const partner = partnerId != null ? graph.members.get(partnerId) : undefined
    const father = focus.gender === 'male' ? focus : partner
    const mother = focus.gender === 'female' ? focus : partner
    const siblings = data.members.filter((c) => c.father_id === focus.id || c.mother_id === focus.id).length
    setLocalForm({ mode: 'create', defaults: { father_id: father?.id ?? null, mother_id: mother?.id ?? null, birth_order: siblings + 1 } })
  }
  const addSpouse = () => {
    if (!focus) return
    setLocalForm({
      mode: 'create',
      defaults: { gender: focus.gender === 'male' ? 'female' : 'male', generation: graph.generationOf.get(focus.id) ?? focus.generation },
      linkSpouseTo: focus,
    })
  }

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div className="flex flex-col gap-6">
        {/* Thanh tiêu đề */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-container/20 text-primary">
              <Icon name="diversity_3" className="text-[24px]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline-sm text-headline-sm text-on-surface">Quản lý thành viên</h1>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-label-md text-label-md text-primary">{data.members.length} thành viên</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Thêm, sửa hồ sơ và kéo thả để nối quan hệ cha mẹ – vợ chồng – con cái.</p>
            </div>
          </div>
          <Button variant="primary" icon="person_add" onClick={() => setLocalForm({ mode: 'create', defaults: { generation: 1 } })}>
            Thêm thành viên mới
          </Button>
        </div>

        {!focus ? (
          <div className="flex flex-col items-center rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-card">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-primary">
              <Icon name="park" className="text-[28px]" />
            </div>
            <h2 className="font-headline-md text-headline-md text-on-surface">Bắt đầu từ cụ tổ</h2>
            <p className="mt-2 max-w-md font-body-md text-body-md text-on-surface-variant">
              Thêm người cao nhất mà dòng họ còn ghi nhận (Đời 1). Sau đó thêm vợ và các con của cụ ngay trên sơ đồ.
            </p>
            <Button className="mt-6" variant="create" icon="person_add" onClick={() => setLocalForm({ mode: 'create', defaults: { generation: 1, gender: 'male' } })}>
              Thêm cụ tổ
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-4">
              <MemberPool
                graph={graph}
                unassigned={unassigned}
                focusId={focusId}
                onFocus={setFocus}
                onEdit={(mem) => setLocalForm({ mode: 'edit', member: mem })}
                onDelete={askDelete}
              />
              <div className="flex items-start gap-3 rounded-xl bg-secondary-fixed/50 p-space-md shadow-sm">
                <Icon name="tips_and_updates" className="mt-0.5 text-[24px] text-secondary" />
                <div>
                  <h4 className="font-title-sm text-title-sm text-on-secondary-fixed">Mẹo liên kết nhanh</h4>
                  <p className="mt-1 font-body-sm text-body-sm text-on-secondary-fixed-variant">
                    Giữ biểu tượng <Icon name="drag_indicator" className="align-middle text-[16px]" /> để kéo thẻ, thả vào ô viền nét đứt bên phải. Trên điện thoại: chạm giữ một
                    chút rồi kéo. Bấm vào tên để xem sơ đồ quanh người đó.
                  </p>
                </div>
              </div>
            </div>
            <div id="branch-editor" className="scroll-mt-20 lg:col-span-8">
              <BranchEditor
                graph={graph}
                focus={focus}
                dragging={!!dragging}
                onFocus={setFocus}
                onEdit={(mem) => setLocalForm({ mode: 'edit', member: mem })}
                onAddChild={addChild}
                onAddSpouse={addSpouse}
                onUnlinkChild={(child) =>
                  setConfirm({
                    title: `Gỡ ${child.full_name} khỏi cha mẹ?`,
                    confirmLabel: 'Gỡ liên kết',
                    body: <p>Người này (và con cháu) vẫn còn trong dòng họ, chỉ mất liên kết cha mẹ và chuyển về "Chờ xếp nhánh" nếu không còn quan hệ nào khác.</p>,
                    run: async () => {
                      await m.setParents.mutateAsync({ childId: child.id, fatherId: null, motherId: null })
                      toast(`Đã gỡ ${child.full_name} khỏi cha mẹ`)
                    },
                  })
                }
                onRemoveMarriage={(marriage: Marriage, spouse: Member) =>
                  setConfirm({
                    title: 'Gỡ quan hệ vợ chồng?',
                    confirmLabel: 'Gỡ quan hệ',
                    danger: true,
                    body: (
                      <p>
                        Xóa ghi nhận <strong>{focus.full_name}</strong> và <strong>{spouse.full_name}</strong> là vợ chồng. Nếu chỉ là đã ly hôn, hãy dùng nút "Đánh dấu đã ly hôn" thay vì gỡ.
                      </p>
                    ),
                    run: async () => {
                      await m.deleteMarriage.mutateAsync(marriage.id)
                      toast('Đã gỡ quan hệ vợ chồng')
                    },
                  })
                }
                onToggleDivorce={(marriage) =>
                  attempt(
                    () => m.updateMarriage.mutateAsync({ id: marriage.id, patch: { status: marriage.status === 'divorced' ? 'married' : 'divorced' } }),
                    marriage.status === 'divorced' ? 'Đã đánh dấu đang là vợ chồng' : 'Đã đánh dấu đã ly hôn',
                  )
                }
              />
            </div>
          </div>
        )}
      </div>

      <DragOverlay dropAnimation={null}>
        {dragging && (
          <div className="flex w-64 cursor-grabbing items-center gap-3 rounded-lg bg-surface-container-lowest p-2 shadow-xl ring-2 ring-primary-container">
            <Avatar member={dragging} size={40} />
            <span className="truncate font-title-sm text-title-sm">{dragging.full_name}</span>
          </div>
        )}
      </DragOverlay>

      <MemberFormDrawer state={formState} graph={graph} onClose={closeForm} onSaved={onSaved} onDelete={askDelete} />
      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title ?? ''}
        confirmLabel={confirm?.confirmLabel ?? ''}
        danger={confirm?.danger}
        busy={busy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      >
        {confirm?.body}
      </ConfirmDialog>
    </DndContext>
  )
}
