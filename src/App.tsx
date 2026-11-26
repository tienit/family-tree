import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router'
import { RequireAdmin } from './auth/RequireAdmin'
import { RequireAuth } from './auth/RequireAuth'
import { AppShell } from './components/layout/AppShell'
import { Splash } from './components/layout/CenteredCard'
import AuthPage from './features/auth/AuthPage'
import NotFoundPage from './features/NotFoundPage'

// Trang cây (React Flow + dagre) khá nặng: tải riêng khi cần để trang đăng nhập mở nhanh.
const lazyDashboard = () => import('./features/dashboard/DashboardPage').then((m) => ({ Component: m.default }))
const lazyMembers = () => import('./features/members/MembersPage').then((m) => ({ Component: m.default }))
const lazyProfile = () => import('./features/profile/MyProfilePage').then((m) => ({ Component: m.default }))
const lazySettings =() => import('./features/settings/SettingsPage').then((m) => ({ Component: m.default }))

// Trang trong khung AppShell: phải đăng nhập + đã được duyệt (RequireAuth).
const shellRoutes: RouteObject[] = [
  { index: true, lazy: lazyDashboard },
  { path: 'me', lazy: lazyProfile },
  // Chỉ admin
  {
    element: <RequireAdmin />,
    children: [
      { path: 'members', lazy: lazyMembers },
      { path: 'settings', lazy: lazySettings },
    ],
  },
]

const routes: RouteObject[] = [
  { path: '/login', element: <AuthPage /> },
  // Mở từ link trong email đặt lại mật khẩu: nằm ngoài RequireAuth (tài khoản chờ duyệt / bị khóa vẫn đổi được).
  {
    path: '/reset-password',
    hydrateFallbackElement: <Splash />,
    lazy: () => import('./features/auth/ResetPasswordPage').then((m) => ({ Component: m.default })),
  },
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
  routes.push({
    path: '/demo/me',
    hydrateFallbackElement: <Splash />,
    lazy: () => import('./features/DemoProfilePage').then((m) => ({ Component: m.default })),
  })
  routes.push({
    path: '/demo/settings',
    hydrateFallbackElement: <Splash />,
    lazy: () => import('./features/DemoSettingsPage').then((m) => ({ Component: m.default })),
  })
}

routes.push({ path: '*', element: <NotFoundPage /> })

const router = createBrowserRouter(routes)

export default function App() {
  return <RouterProvider router={router} />
}
