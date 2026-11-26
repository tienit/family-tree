import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    'Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_PUBLISHABLE_KEY. ' +
      'Local: kiểm tra file .env.local. Vercel: Settings → Environment Variables.',
  )
}

/** Kết nối Supabase dùng chung toàn app. Quyền đọc/ghi do RLS trong database quyết định. */
export const supabase = createClient<Database>(url, publishableKey)
