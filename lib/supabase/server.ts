import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getSupabaseConfig } from '@/lib/supabase/config'

export async function createClient() {
  const config = getSupabaseConfig()

  if (!config) {
    throw new Error('Supabase requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.')
  }

  const cookieStore = await cookies()

  return createServerClient(config.url, config.publishableKey, {
    cookieOptions: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Server Components cannot mutate cookies; proxy.ts refreshes the session.
        }
      },
    },
  })
}
