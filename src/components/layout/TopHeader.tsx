import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Icon } from '../ui/Icon'

/** Chữ cái đại diện: tên tiếng Việt lấy chữ đầu của TÊN (từ cuối), vd "Nguyễn Văn An" → "A". */
function initial(name: string) {
  const parts = name.trim().split(/\s+/)
  return (parts[parts.length - 1]?.charAt(0) ?? '?').toUpperCase()
}

type TopHeaderProps = {
  userName?: string
  isAdmin?: boolean
}

/** Thanh trên cùng: ô tìm thành viên + tên người đang đăng nhập. */
export function TopHeader({ userName, isAdmin }: TopHeaderProps) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')

  // Tìm kiếm chuyển về trang cây với ?q=..., trang cây sẽ làm nổi bật người khớp tên.
  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/')
  }

  return (
    <header className="fixed left-0 right-0 top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-surface-container bg-surface-container-lowest px-4 shadow-sm md:left-16 md:px-6">
      <form role="search" onSubmit={onSearch} className="flex w-full max-w-sm">
        <label htmlFor="member-search" className="sr-only">
          Tìm kiếm thành viên
        </label>
        <input
          id="member-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm kiếm thành viên..."
          className="w-full rounded-l-lg border border-surface-container-high bg-surface-container-lowest py-1.5 pl-3.5 pr-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary-container focus:outline-none focus:ring-1 focus:ring-primary-container"
        />
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="flex items-center justify-center rounded-r-lg bg-primary-container px-3 py-1.5 text-on-primary transition hover:bg-primary"
        >
          <Icon name="search" className="text-[18px]" />
        </button>
      </form>

      {userName && (
        <Link
          to="/me"
          title="Hồ sơ của tôi"
          className="flex shrink-0 items-center gap-2.5 border-l border-surface-container pl-3 hover:opacity-80"
        >
          <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-surface-container-high font-title-sm text-title-sm text-on-surface-variant">
            {initial(userName)}
          </div>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="font-title-sm text-title-sm text-on-surface">{userName}</span>
            {isAdmin && <span className="font-label-sm text-label-sm text-secondary">Quản trị viên</span>}
          </span>
        </Link>
      )}
    </header>
  )
}
