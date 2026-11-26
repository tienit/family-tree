import { MembersWorkspace } from './members/MembersPage'
import { AvatarProvider } from './tree/AvatarProvider'
import { demoMarriages, demoMembers, demoSettings } from './tree/demoData'

/**
 * Trang /demo/members: xem thử màn hình Quản lý thành viên với DỮ LIỆU MẪU (chỉ khi chạy local).
 * Chưa đăng nhập nên mọi thao tác lưu sẽ bị database từ chối – dùng để xem giao diện và kéo thả.
 */
export default function DemoMembersPage() {
  return (
    <div className="min-h-screen bg-surface p-4 md:p-margin">
      <p className="mb-4 rounded-lg bg-amber/20 px-4 py-2 font-label-md text-label-md text-[#7a5000]">
        Trang thử với dữ liệu mẫu (chỉ có khi chạy local). Chưa đăng nhập nên thao tác lưu sẽ báo "không có quyền".
      </p>
      <AvatarProvider members={demoMembers}>
        <MembersWorkspace data={{ members: demoMembers, marriages: demoMarriages, settings: demoSettings }} />
      </AvatarProvider>
    </div>
  )
}
