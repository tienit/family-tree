import { useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Drawer } from '../components/ui/Drawer'
import { useToast } from '../components/ui/Toast'
import { Toggle } from '../components/ui/Toggle'

/** Trang xem trước các component dùng chung. Chỉ có khi chạy local (npm run dev). */
export default function UiKitPage() {
  const toast = useToast()
  const [on, setOn] = useState(true)
  const [drawer, setDrawer] = useState(false)

  return (
    <div className="space-y-6">
      <h1 className="font-headline-md text-headline-md">Bộ component (chỉ hiện khi dev)</h1>

      <section className="space-y-3 rounded-xl bg-surface-container-lowest p-space-lg shadow-card">
        <h2 className="font-title-lg text-title-lg">Nút</h2>
        <div className="flex flex-wrap gap-3">
          <Button icon="search">Chính</Button>
          <Button variant="create" icon="add">Tạo mới</Button>
          <Button variant="edit" icon="edit">Sửa</Button>
          <Button variant="share" icon="share">Chia sẻ</Button>
          <Button variant="danger" icon="delete">Xóa</Button>
          <Button variant="ghost">Hủy</Button>
          <Button disabled>Đang tắt</Button>
        </div>
      </section>

      <section className="space-y-3 rounded-xl bg-surface-container-lowest p-space-lg shadow-card">
        <h2 className="font-title-lg text-title-lg">Nhãn</h2>
        <div className="flex flex-wrap gap-2">
          <Badge tone="danger">Đó là bạn :)</Badge>
          <Badge tone="danger">Đã mất</Badge>
          <Badge tone="warning">Chờ duyệt</Badge>
          <Badge tone="success">Đang hoạt động</Badge>
          <Badge tone="admin">Admin</Badge>
          <Badge tone="info">Đời 3</Badge>
          <Badge>Bị khóa</Badge>
        </div>
      </section>

      <section className="max-w-md space-y-1 rounded-xl bg-surface-container-lowest p-space-lg shadow-card">
        <h2 className="font-title-lg text-title-lg">Công tắc</h2>
        <Toggle checked={on} onChange={setOn} label="Hiển thị ngày mất" description="Hiện năm mất trên thẻ thành viên" />
        <Toggle checked={false} onChange={() => {}} label="Đang tắt" disabled />
      </section>

      <section className="flex flex-wrap gap-3 rounded-xl bg-surface-container-lowest p-space-lg shadow-card">
        <Button variant="ghost" icon="person_add" onClick={() => setDrawer(true)}>Mở drawer</Button>
        <Button variant="ghost" icon="check_circle" onClick={() => toast('Đã lưu thành viên')}>Toast thành công</Button>
        <Button variant="ghost" icon="error" onClick={() => toast('Không lưu được, thử lại', 'error')}>Toast lỗi</Button>
      </section>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        icon="person_add"
        title="Thêm thành viên mới"
        subtitle="Nhập thông tin nhân thân & thế thứ gia phả"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDrawer(false)}>Hủy</Button>
            <Button icon="save" onClick={() => setDrawer(false)}>Lưu</Button>
          </>
        }
      >
        <p className="font-body-md text-body-md text-on-surface-variant">Nội dung form sẽ làm ở bước 6.</p>
      </Drawer>
    </div>
  )
}
