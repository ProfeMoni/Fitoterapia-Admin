import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

type AdminAccess =
  | { user: User; reason: null }
  | { user: null; reason: 'configuration' | 'unauthenticated' | 'forbidden' }

const getAdminAccess = cache(async (): Promise<AdminAccess> => {
  if (!getSupabaseConfig()) return { user: null, reason: 'configuration' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) return { user: null, reason: 'unauthenticated' }
  if (data.user.app_metadata?.role !== 'admin') return { user: null, reason: 'forbidden' }

  return { user: data.user, reason: null }
})

export async function requireAdmin() {
  const access = await getAdminAccess()

  if (!access.user) {
    if (access.reason === 'configuration') {
      redirect('/admin/login?error=configuration')
    }
    if (access.reason === 'forbidden') {
      redirect('/admin/login?error=forbidden')
    }
    redirect('/admin/login')
  }

  return access.user
}
