import { DEMO_SELF_ID, demoProfiles } from './settings/demoProfiles'
import { SettingsWorkspace } from './settings/SettingsPage'
import { demoMarriages, demoMembers, demoSettings } from './tree/demoData'

/**
 * Trang /demo/settings: xem thử màn hình Cài đặt & phân quyền với DỮ LIỆU MẪU (chỉ khi chạy local).
 * Chưa đăng nhập nên mọi thao tác lưu sẽ bị database từ chối; nút sao lưu vẫn tải được file từ dữ liệu mẫu.
 */
export default function DemoSettingsPage() {
  return (
    <div className="min-h-screen bg-surface p-4 md:p-margin">
      <p className="mb-4 rounded-lg bg-amber/20 px-4 py-2 font-label-md text-label-md text-[#7a5000]">
        Trang thử với dữ liệu mẫu (chỉ có khi chạy local). Chưa đăng nhập nên thao tác lưu sẽ báo "không có quyền".
      </p>
      <SettingsWorkspace
        data={{ members: demoMembers, marriages: demoMarriages, settings: demoSettings }}
        profiles={demoProfiles}
        selfId={DEMO_SELF_ID}
      />
    </div>
  )
}
