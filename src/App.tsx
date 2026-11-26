import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router'
import { RequireAdmin } from './auth/RequireAdmin'
import { RequireAuth } from './auth/RequireAuth'
import { AppShell } from './components/layout/AppShell'
import AuthPage from './features/auth/AuthPage'
import DashboardPage from './features/dashboard/DashboardPage'
import MembersPage from './features/members/MembersPage'
import NotFoundPage from './features/NotFoundPage'
import MyProfilePage from './features/profile/MyProfilePage'
import SettingsPage from './features/settings/SettingsPage'
import UiKitPage from './features/UiKitPage'

// Trang trong khung AppShell: phải đăng nhập + đã được duyệt (RequireAuth).
const shellRoutes: RouteObject[] = [
  { index: true, element: <DashboardPage /> },
  { path: 'me', element: <MyProfilePage /> },
  { path: 'settings', element: <SettingsPage /> },
  // Chỉ admin
  { element: <RequireAdmin />, children: [{ path: 'members', element: <MembersPage /> }] },
]

if (import.meta.env.DEV) {
  shellRoutes.push({ path: 'ui', element: <UiKitPage /> })
}

const router = createBrowserRouter([
  { path: '/login', element: <AuthPage /> },
  {
    path: '/',
    element: <RequireAuth />,
    children: [{ element: <AppShell />, children: shellRoutes }],
  },
  { path: '*', element: <NotFoundPage /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
