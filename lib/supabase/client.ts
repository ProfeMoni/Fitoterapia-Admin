'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

let browserClient: SupabaseClient | undefined

export function createClient(url: string, publishableKey: string) {
  browserClient ??= createBrowserClient(url, publishableKey, {
    cookieOptions: { secure: process.env.NODE_ENV === 'production' },
  })

  return browserClient
}
