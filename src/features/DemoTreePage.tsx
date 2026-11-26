import { useSearchParams } from 'react-router'
import { FamilyTreeView } from './dashboard/FamilyTreeView'
import { demoMarriages, demoMembers, demoSelfMemberId, demoSettings } from './tree/demoData'

/**
 * Trang /demo: xem thử cây với DỮ LIỆU MẪU, không cần đăng nhập, không đụng database.
 * Chỉ có khi chạy local (npm run dev), không có trong bản deploy.
 * Thử tìm kiếm: /demo?q=duc   Đổi chế độ mặc định: /demo?view=mindmap
 */
export default function DemoTreePage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view')
  const settings = view ? { ...demoSettings, default_view: view } : demoSettings
  return (
    <div className="min-h-screen bg-surface p-4 md:p-margin">
      <p className="mb-4 rounded-lg bg-amber/20 px-4 py-2 font-label-md text-label-md text-[#7a5000]">
        Trang thử với dữ liệu mẫu (chỉ có khi chạy local). Đang xem như "Nguyễn Văn An" với quyền quản trị.
      </p>
      <FamilyTreeView
        key={view ?? ''}
        data={{ members: demoMembers, marriages: demoMarriages, settings }}
        selfMemberId={demoSelfMemberId}
        isAdmin
        searchQuery={params.get('q') ?? ''}
        onClearSearch={() => setParams({})}
        onAddMember={() => alert('Trang demo: thêm thành viên làm ở bước 6')}
        onEditMember={(id) => alert(`Trang demo: sửa thành viên #${id} làm ở bước 6`)}
      />
    </div>
  )
}
