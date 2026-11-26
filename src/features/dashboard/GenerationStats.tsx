import { Icon } from '../../components/ui/Icon'
import type { GenerationStat } from '../tree/model'

const pct = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0)
// % Nữ = 100 − % Nam để hai số luôn cộng đủ 100% (tránh 38% + 63% do làm tròn).
const femalePct = (male: number, total: number) => (total ? 100 - pct(male, total) : 0)

function RatioBar({ male, female, thick }: { male: number; female: number; thick?: boolean }) {
  const total = male + female
  return (
    <div
      className={`flex w-full overflow-hidden rounded-full bg-surface-container ${thick ? 'h-2' : 'h-1.5'}`}
      role="img"
      aria-label={`${male} nam, ${female} nữ`}
    >
      <div className="h-full bg-tertiary transition-all duration-500" style={{ width: `${pct(male, total)}%` }} />
      <div className="h-full bg-secondary transition-all duration-500" style={{ width: `${femalePct(male, total)}%` }} />
    </div>
  )
}

/** Thẻ tổng quan + mỗi Đời một thẻ (số người, tỉ lệ Nam/Nữ, số người đã mất). */
export function GenerationStats({ overall, byGeneration }: { overall: GenerationStat; byGeneration: GenerationStat[] }) {
  const minGen = byGeneration[0]?.generation
  return (
    <div className="flex snap-x gap-4 overflow-x-auto pb-1">
      <section className="flex min-w-[240px] flex-1 snap-start flex-col justify-between rounded-xl bg-surface-container-lowest p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">Tổng quan dòng tộc</span>
          <Icon name="groups" className="text-[20px] text-primary" />
        </div>
        <div className="mb-2 flex items-baseline gap-2">
          <span className="font-headline-lg text-headline-lg text-primary">{overall.total}</span>
          <span className="font-title-sm text-title-sm text-on-surface-variant">
            người / {byGeneration.length} thế hệ
          </span>
        </div>
        <div>
          <div className="mb-1 flex justify-between font-label-sm text-label-sm">
            <span className="text-tertiary">
              {overall.male} Nam ({pct(overall.male, overall.total)}%)
            </span>
            <span className="text-secondary">
              {overall.female} Nữ ({femalePct(overall.male, overall.total)}%)
            </span>
          </div>
          <RatioBar male={overall.male} female={overall.female} thick />
          {overall.deceased > 0 && (
            <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">Đã tạ thế: {overall.deceased} người</p>
          )}
        </div>
      </section>

      {byGeneration.map((g) => (
        <section
          key={g.generation}
          className="flex min-w-[180px] flex-1 snap-start flex-col justify-between rounded-xl bg-surface-container-lowest p-4 shadow-sm"
        >
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-title-sm text-title-sm text-on-surface">
                Đời {g.generation}
                {g.generation === minGen && g.generation === 1 ? ': Thủy tổ' : ''}
              </span>
              <span className="whitespace-nowrap rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant">
                {g.total} người
              </span>
            </div>
            <p className="mb-3 font-body-sm text-body-sm text-on-surface-variant">
              {g.male} Nam · {g.female} Nữ{g.deceased ? ` (Đã tạ thế ${g.deceased})` : ''}
            </p>
          </div>
          <div>
            <RatioBar male={g.male} female={g.female} />
            <div className="mt-1 flex justify-between font-label-sm text-label-sm text-on-surface-variant">
              <span>{pct(g.male, g.total)}% Nam</span>
              <span>{femalePct(g.male, g.total)}% Nữ</span>
            </div>
          </div>
        </section>
      ))}
    </div>
  )
}
