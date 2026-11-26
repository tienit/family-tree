import { Link } from 'react-router'

export default function AuthPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-card">
        <h1 className="font-headline-md text-headline-md text-on-surface">Đăng nhập</h1>
        <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
          Màn hình Đăng nhập / Đăng ký sẽ làm ở bước 4, sau khi kết nối Supabase.
        </p>
        <Link to="/" className="mt-6 inline-block font-label-lg text-label-lg text-primary hover:underline">
          Vào thử khung giao diện →
        </Link>
      </div>
    </div>
  )
}
