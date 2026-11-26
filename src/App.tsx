import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import AuthPage from './features/auth/AuthPage'
import DashboardPage from './features/dashboard/DashboardPage'
import MembersPage from './features/members/MembersPage'
import NotFoundPage from './features/NotFoundPage'
import MyProfilePage from './features/profile/MyProfilePage'
import SettingsPage from './features/settings/SettingsPage'
import UiKitPage from './features/UiKitPage'

// Bước 4 sẽ bọc nhóm route trong AppShell bằng RequireAuth (phải đăng nhập)
// và /members bằng RequireAdmin (chỉ admin).
const shellRoutes: RouteObject[] = [
  { index: true, element: <DashboardPage /> },
  { path: 'members', element: <MembersPage /> },
  { path: 'me', element: <MyProfilePage /> },
  { path: 'settings', element: <SettingsPage /> },
]

if (import.meta.env.DEV) {
  shellRoutes.push({ path: 'ui', element: <UiKitPage /> })
}

const router = createBrowserRouter([
  { path: '/login', element: <AuthPage /> },
  { path: '/', element: <AppShell />, children: shellRoutes },
  { path: '*', element: <NotFoundPage /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
