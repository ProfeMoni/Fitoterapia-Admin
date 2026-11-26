import FitotecaAdmin from '@/components/fitoteca-admin'
import { requireAdmin } from '@/lib/admin-auth'

export default async function AdminPage() {
  const user = await requireAdmin()
  return <FitotecaAdmin email={user.email ?? ''} />
}
