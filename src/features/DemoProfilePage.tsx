import { MemoryRouter } from 'react-router'
import { ProfileWorkspace } from './profile/MyProfilePage'
import { demoProfiles } from './settings/demoProfiles'
import { AvatarProvider } from './tree/AvatarProvider'
import { demoMarriages, demoMembers, demoSettings } from './tree/demoData'

/**
 * Trang /demo/me: xem thử màn hình Hồ sơ của tôi với DỮ LIỆU MẪU (chỉ khi chạy local).
 * Lưu tên / đổi mật khẩu sẽ báo lỗi vì chưa đăng nhập. Thêm ?unlinked=1 để xem trường hợp chưa gắn vào cây.
 */
export default function DemoProfilePage() {
  const unlinked = new URLSearchParams(window.location.search).has('unlinked')
  const profile = { ...demoProfiles[3], member_id: unlinked ? null : 11 } // tài khoản của "Nguyễn Văn An"
  return (
    <div className="min-h-screen bg-surface p-4 md:p-margin">
      <p className="mb-4 rounded-lg bg-amber/20 px-4 py-2 font-label-md text-label-md text-[#7a5000]">
        Trang thử với dữ liệu mẫu (chỉ có khi chạy local). Chưa đăng nhập nên thao tác lưu sẽ báo lỗi.
      </p>
      <MemoryRouter>
        <AvatarProvider members={demoMembers}>
          <ProfileWorkspace profile={profile} data={{ members: demoMembers, marriages: demoMarriages, settings: demoSettings }} />
        </AvatarProvider>
      </MemoryRouter>
    </div>
  )
}
