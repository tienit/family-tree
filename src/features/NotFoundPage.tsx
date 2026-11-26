import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface p-4 text-center">
      <p className="font-headline-lg text-headline-lg text-primary-container">404</p>
      <p className="font-body-lg text-body-lg text-on-surface-variant">Không tìm thấy trang này.</p>
      <Link to="/" className="font-label-lg text-label-lg text-primary hover:underline">
        Về trang cây gia phả
      </Link>
    </div>
  )
}
