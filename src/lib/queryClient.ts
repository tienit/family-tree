import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // dữ liệu coi là mới trong 30 giây, tránh gọi Supabase liên tục
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
