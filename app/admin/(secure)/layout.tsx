import type { ReactNode } from 'react'
import { requireAdmin } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export default async function SecureAdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin()
  return children
}
