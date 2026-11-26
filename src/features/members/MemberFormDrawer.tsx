import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Drawer'
import { Icon } from '../../components/ui/Icon'
import { SelectField } from '../../components/ui/SelectField'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/Toast'
import { dbErrorMessage } from '../../lib/dbErrors'
import type { Member } from '../../types/db'
import { Avatar } from '../tree/Avatar'
import { memberDescendantIds, type FamilyGraph } from '../tree/model'
import { useMemberMutations } from './api'
import { memberSchema, toFormValues, toMemberInput, type MemberFormInput, type MemberFormOutput } from './memberSchema'

export type MemberFormState =
  | { mode: 'create'; defaults?: Partial<Member> }
  | { mode: 'edit'; member: Member }
  | null

type Props = {
  state: MemberFormState
  graph: FamilyGraph
  onClose: () => void
  onSaved: (member: Member) => void
  onDelete: (member: Member) => void
}

const MAX_FILE = 15 * 1024 * 1024 // ảnh gốc tối đa 15 MB (sẽ được thu nhỏ trước khi tải lên)

/** Drawer thêm / sửa thành viên (theo màn hình quan-ly-thanh-vien của Stitch). */
export function MemberFormDrawer({ state, graph, onClose, onSaved, onDelete }: Props) {
  const editing = state?.mode === 'edit' ? state.member : null
  return (
    <Drawer
      open={!!state}
      onClose={onClose}
      icon={editing ? 'edit' : 'person_add'}
      title={editing ? `Sửa: ${editing.full_name}` : 'Thêm thành viên mới'}
      subtitle="Nhập thông tin nhân thân & thế thứ gia phả"
      footer={
        state && (
          <>
            {editing && (
              <Button variant="ghost" icon="delete" className="mr-auto !text-error" onClick={() => onDelete(editing)}>
                Xóa
              </Button>
            )}
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" form="member-form" icon="save">
              Lưu thành viên
            </Button>
          </>
        )
      }
    >
      {/* key: mở form cho người khác thì tạo form mới hoàn toàn (không dính dữ liệu cũ) */}
      {state && <MemberForm key={editing ? `e${editing.id}` : 'new'} state={state} graph={graph} onSaved={onSaved} />}
    </Drawer>
  )
}

function MemberForm({ state, graph, onSaved }: { state: NonNullable<MemberFormState>; graph: FamilyGraph; onSaved: (m: Member) => void }) {
  const toast = useToast()
  const mutations = useMemberMutations()
  const editing = state.mode === 'edit' ? state.member : null
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MemberFormInput, unknown, MemberFormOutput>({
    resolver: zodResolver(memberSchema),
    defaultValues: toFormValues(state.mode === 'edit' ? state.member : state.defaults),
  })
  const [isDeceased, fatherId, motherId, gender] = useWatch({ control, name: ['is_deceased', 'father_id', 'mother_id', 'gender'] })

  // --- Ảnh ---
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl])
  const pickFile = (file: File | undefined) => {
    if (!file) return
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setServerError('Chỉ nhận ảnh JPG, PNG hoặc WebP.')
    if (file.size > MAX_FILE) return setServerError('Ảnh quá lớn (tối đa 15 MB).')
    setServerError(null)
    setAvatarFile(file)
    setRemoveAvatar(false)
    setPreviewUrl(URL.createObjectURL(file))
  }

  // --- Lựa chọn cha / mẹ ---
  const blocked = useMemo(
    () => (editing ? new Set([editing.id, ...memberDescendantIds(graph.members.values(), editing.id)]) : new Set<number>()),
    [graph, editing],
  )
  const sortedMembers = useMemo(
    () =>
      [...graph.members.values()]
        .filter((m) => !blocked.has(m.id))
        .sort((a, b) => (graph.generationOf.get(a.id) ?? 0) - (graph.generationOf.get(b.id) ?? 0) || a.full_name.localeCompare(b.full_name, 'vi')),
    [graph, blocked],
  )
  const label = (m: Member) => `${m.full_name} (Đời ${graph.generationOf.get(m.id) ?? m.generation}${m.birth_year ? `, ${m.birth_year}` : ''})`
  const fathers = sortedMembers.filter((m) => m.gender === 'male')
  // Đã chọn cha: đưa các bà vợ của ông lên đầu danh sách mẹ.
  const wivesOfFather = useMemo(() => {
    if (!fatherId) return new Set<number>()
    const unit = graph.units.get(graph.unitOf.get(Number(fatherId)) ?? '')
    const wives = unit?.primary.id === Number(fatherId) ? unit.spouses.map((s) => s.member.id) : []
    const cross = graph.crossMarriages.filter((c) => c.marriage.husband_id === Number(fatherId)).map((c) => c.marriage.wife_id)
    return new Set([...wives, ...cross])
  }, [graph, fatherId])
  const mothers = sortedMembers.filter((m) => m.gender === 'female')
  const mothersFirst = [...mothers.filter((m) => wivesOfFather.has(m.id)), ...mothers.filter((m) => !wivesOfFather.has(m.id))]

  const hasParents = !!fatherId || !!motherId
  const parentGen = (() => {
    const p = graph.members.get(Number(fatherId || motherId))
    return p ? (graph.generationOf.get(p.id) ?? p.generation) + 1 : null
  })()

  // Không cho đổi giới tính khi đã có vợ/chồng hoặc con (sẽ làm sai quan hệ cha/mẹ, vợ/chồng).
  const genderLocked = useMemo(() => {
    if (!editing) return false
    const hasKids = [...graph.members.values()].some((m) => m.father_id === editing.id || m.mother_id === editing.id)
    const unit = graph.units.get(graph.unitOf.get(editing.id) ?? '')
    const hasSpouse = !!unit && (unit.primary.id !== editing.id || unit.spouses.length > 0)
    const hasCross = graph.crossMarriages.some((c) => c.marriage.husband_id === editing.id || c.marriage.wife_id === editing.id)
    return hasKids || hasSpouse || hasCross
  }, [graph, editing])

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null)
    const input = toMemberInput(values)
    try {
      if (editing) {
        const saved = await mutations.update.mutateAsync({
          id: editing.id,
          patch: input,
          avatar: removeAvatar ? 'remove' : avatarFile,
          oldPath: editing.avatar_path,
        })
        toast(`Đã lưu ${saved.full_name}`)
        onSaved(saved)
      } else {
        const saved = await mutations.create.mutateAsync({ input, avatar: avatarFile })
        toast(`Đã thêm ${saved.full_name}`)
        onSaved(saved)
      }
    } catch (e) {
      setServerError(dbErrorMessage(e))
    }
  })

  const shownAvatar = removeAvatar ? null : previewUrl
  const avatarMember = { full_name: editing?.full_name ?? '?', gender, avatar_path: removeAvatar ? null : editing?.avatar_path }

  return (
    <form id="member-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {isSubmitting && <span className="sr-only" role="status">Đang lưu...</span>}
      {serverError && (
        <div role="alert" className="flex items-start gap-2 rounded-lg bg-error-container p-space-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 text-[20px]" />
          <span className="font-body-md text-body-md">{serverError}</span>
        </div>
      )}

      {/* Ảnh đại diện */}
      <div className="flex flex-col items-center gap-4 rounded-xl bg-surface-container-low p-4 sm:flex-row">
        <Avatar member={avatarMember} previewUrl={shownAvatar} size={80} />
        <div className="flex flex-col gap-2 text-center sm:text-left">
          <p className="font-title-sm text-title-sm text-on-surface">Ảnh chân dung</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">JPG, PNG hoặc WebP. Ảnh tự được thu nhỏ trước khi tải lên.</p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button variant="ghost" icon="photo_camera" onClick={() => fileRef.current?.click()}>
              Chọn ảnh
            </Button>
            {(avatarFile || (editing?.avatar_path && !removeAvatar)) && (
              <Button
                variant="ghost"
                icon="delete"
                onClick={() => {
                  setAvatarFile(null)
                  setPreviewUrl(null)
                  setRemoveAvatar(!!editing?.avatar_path)
                }}
              >
                Bỏ ảnh
              </Button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
        </div>
      </div>

      <Section icon="badge" title="Nhân thân">
        <TextField label="Họ và tên *" placeholder="Ví dụ: Nguyễn Văn An" error={errors.full_name?.message} {...register('full_name')} />
        <TextField label="Tên tự / Tên thường gọi" placeholder="Ví dụ: Cụ Phúc, Bác Hai..." error={errors.nickname?.message} {...register('nickname')} />
        <fieldset disabled={genderLocked}>
          <legend className="mb-1 font-label-md text-label-md text-on-surface">Giới tính *</legend>
          <div className="flex gap-2">
            {(['male', 'female'] as const).map((g) => (
              <label key={g} className="flex cursor-pointer items-center gap-2 rounded-full bg-surface-container-low px-4 py-2 has-[:checked]:bg-primary-fixed has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70">
                <input type="radio" value={g} className="text-primary focus:ring-primary" {...register('gender')} />
                <span className="font-label-lg text-label-lg">{g === 'male' ? 'Nam' : 'Nữ'}</span>
              </label>
            ))}
          </div>
          {genderLocked && (
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Không đổi được giới tính khi người này đã có vợ/chồng hoặc con.</p>
          )}
        </fieldset>
        <DateRow
          legend="Ngày sinh (dương lịch, có thể chỉ nhập năm)"
          fields={[
            ['Ngày', 'birth_day'],
            ['Tháng', 'birth_month'],
            ['Năm', 'birth_year'],
          ]}
          register={register}
          errors={errors}
        />
        <label className="flex w-fit cursor-pointer items-center gap-2">
          <input type="checkbox" className="h-4 w-4 rounded text-primary focus:ring-primary" {...register('is_deceased')} />
          <span className="font-label-lg text-label-lg text-on-surface">Đã mất</span>
        </label>
        {isDeceased && (
          <>
            <DateRow
              legend="Ngày mất (dương lịch)"
              fields={[
                ['Ngày', 'death_day'],
                ['Tháng', 'death_month'],
                ['Năm', 'death_year'],
              ]}
              register={register}
              errors={errors}
            />
            <div>
              <DateRow
                legend="Ngày giỗ (âm lịch)"
                fields={[
                  ['Ngày', 'gio_lunar_day'],
                  ['Tháng', 'gio_lunar_month'],
                ]}
                register={register}
                errors={errors}
              />
              <label className="mt-2 flex w-fit cursor-pointer items-center gap-2">
                <input type="checkbox" className="h-4 w-4 rounded text-primary focus:ring-primary" {...register('gio_lunar_leap')} />
                <span className="font-body-md text-body-md text-on-surface">Tháng nhuận</span>
              </label>
            </div>
            <TextField label="Nơi an táng / Mộ phần" placeholder="Ví dụ: Nghĩa trang làng Đông" error={errors.burial_place?.message} {...register('burial_place')} />
          </>
        )}
      </Section>

      <Section icon="account_tree" title="Thế thứ trong gia phả">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Cha" error={errors.father_id?.message} {...register('father_id')}>
            <option value="">Không có / chưa rõ</option>
            {fathers.map((m) => (
              <option key={m.id} value={m.id}>
                {label(m)}
              </option>
            ))}
          </SelectField>
          <SelectField label="Mẹ" error={errors.mother_id?.message} hint={wivesOfFather.size ? 'Vợ của người cha được xếp lên đầu' : undefined} {...register('mother_id')}>
            <option value="">Không có / chưa rõ</option>
            {mothersFirst.map((m) => (
              <option key={m.id} value={m.id}>
                {label(m)}
              </option>
            ))}
          </SelectField>
          {hasParents ? (
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface">Đời</span>
              <p className="rounded-lg bg-surface-container-low px-3 py-2.5 font-body-md text-body-md text-on-surface-variant">
                Đời {parentGen ?? '?'} (tự tính theo cha/mẹ)
              </p>
            </div>
          ) : (
            <TextField label="Đời (thế hệ)" inputMode="numeric" placeholder="1" error={errors.generation?.message} {...register('generation')} />
          )}
          <TextField
            label="Thứ tự sinh trong gia đình"
            inputMode="numeric"
            placeholder="1 = con trưởng, 2, 3..."
            error={errors.birth_order?.message}
            {...register('birth_order')}
          />
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Vợ/chồng được thêm ở sơ đồ bên phải: kéo người vào ô "Thả vợ/chồng".
        </p>
      </Section>

      <Section icon="history_edu" title="Ghi chép thêm">
        <TextField label="Nghề nghiệp / Chức vị" placeholder="Kỹ sư, Giáo viên, Cử nhân..." error={errors.occupation?.message} {...register('occupation')} />
        <div className="flex flex-col gap-1">
          <label htmlFor="bio" className="font-label-md text-label-md text-on-surface">
            Tiểu sử ngắn / Công trạng
          </label>
          <textarea
            id="bio"
            rows={4}
            placeholder="Ghi chép sơ lược về cuộc đời, công đức để con cháu noi gương..."
            className="w-full rounded-lg border-0 bg-surface-container-low px-3 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary-container"
            {...register('bio')}
          />
        </div>
      </Section>
    </form>
  )
}

function Section({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h4 className="flex items-center gap-1.5 font-title-md text-title-md text-on-surface">
        <Icon name={icon} className="text-[20px] text-primary" />
        {title}
      </h4>
      {children}
    </section>
  )
}

type DateKey = 'birth_day' | 'birth_month' | 'birth_year' | 'death_day' | 'death_month' | 'death_year' | 'gio_lunar_day' | 'gio_lunar_month'

function DateRow({
  legend,
  fields,
  register,
  errors,
}: {
  legend: string
  fields: Array<[string, DateKey]>
  register: ReturnType<typeof useForm<MemberFormInput, unknown, MemberFormOutput>>['register']
  errors: ReturnType<typeof useForm<MemberFormInput, unknown, MemberFormOutput>>['formState']['errors']
}) {
  const messages = fields.map(([, k]) => errors[k]?.message).filter(Boolean)
  return (
    <fieldset>
      <legend className="mb-1 font-label-md text-label-md text-on-surface">{legend}</legend>
      <div className="flex gap-2">
        {fields.map(([lbl, k]) => (
          <div key={k} className={k.endsWith('year') ? 'w-28' : 'w-20'}>
            <label htmlFor={k} className="sr-only">
              {lbl}
            </label>
            <input
              id={k}
              inputMode="numeric"
              placeholder={lbl}
              aria-invalid={!!errors[k]}
              className={`w-full rounded-lg border-0 bg-surface-container-low px-3 py-2.5 text-center font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 ${
                errors[k] ? 'ring-2 ring-error' : 'focus:ring-primary-container'
              }`}
              {...register(k)}
            />
          </div>
        ))}
      </div>
      {messages.length > 0 && (
        <p role="alert" className="mt-1 font-body-sm text-body-sm text-error">
          {messages[0]}
        </p>
      )}
    </fieldset>
  )
}
