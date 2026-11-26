import { Icon } from '../ui/Icon'

type ComingSoonProps = {
  title: string
  icon: string
  note: string
}

/** Trang tạm cho các màn hình chưa làm. Sẽ bị thay dần ở các bước sau. */
export function ComingSoon({ title, icon, note }: ComingSoonProps) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-card">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-primary">
        <Icon name={icon} className="text-[28px]" />
      </div>
      <h1 className="font-headline-md text-headline-md text-on-surface">{title}</h1>
      <p className="mt-2 max-w-md font-body-md text-body-md text-on-surface-variant">{note}</p>
    </section>
  )
}
