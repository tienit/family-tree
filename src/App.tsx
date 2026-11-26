import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router'
import { RequireAdmin } from './auth/RequireAdmin'
import { RequireAuth } from './auth/RequireAuth'
import { AppShell } from './components/layout/AppShell'
import { Splash } from './components/layout/CenteredCard'
import AuthPage from './features/auth/AuthPage'
import NotFoundPage from './features/NotFoundPage'
import MyProfilePage from './features/profile/MyProfilePage'
import SettingsPage from './features/settings/SettingsPage'

// Trang cây (React Flow + dagre) khá nặng: tải riêng khi cần để trang đăng nhập mở nhanh.
const lazyDashboard = () => import('./features/dashboard/DashboardPage').then((m) => ({ Component: m.default }))
const lazyMembers = () => import('./features/members/MembersPage').then((m) => ({ Component: m.default }))

// Trang trong khung AppShell: phải đăng nhập + đã được duyệt (RequireAuth).
const shellRoutes: RouteObject[] = [
  { index: true, lazy: lazyDashboard },
  { path: 'me', element: <MyProfilePage /> },
  { path: 'settings', element: <SettingsPage /> },
  // Chỉ admin
  { element: <RequireAdmin />, children: [{ path: 'members', lazy: lazyMembers }] },
]

const routes: RouteObject[] = [
  { path: '/login', element: <AuthPage /> },
  {
    path: '/',
    element: <RequireAuth />,
    // Màn hình chờ khi mở thẳng một trang đang được tải lười (lazy)
    hydrateFallbackElement: <Splash />,
    children: [{ element: <AppShell />, children: shellRoutes }],
  },
]

// Chỉ khi chạy local: /ui (bộ component) và /demo (cây với dữ liệu mẫu, không cần đăng nhập).
if (import.meta.env.DEV) {
  shellRoutes.push({ path: 'ui', lazy: () => import('./features/UiKitPage').then((m) => ({ Component: m.default })) })
  routes.push({
    path: '/demo',
    hydrateFallbackElement: <Splash />,
    lazy: () => import('./features/DemoTreePage').then((m) => ({ Component: m.default })),
  })
  routes.push({
    path: '/demo/members',
    hydrateFallbackElement: <Splash />,
    lazy: () => import('./features/DemoMembersPage').then((m) => ({ Component: m.default })),
  })
}

routes.push({ path: '*', element: <NotFoundPage /> })

const router = createBrowserRouter(routes)

export default function App() {
  return <RouterProvider router={router} />
}
