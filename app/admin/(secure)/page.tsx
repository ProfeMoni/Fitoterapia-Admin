import FitotecaAdmin from '@/components/fitoteca-admin'
import { requireAdmin } from '@/lib/admin-auth'
import { getFitotecaDocuments } from '@/lib/supabase/fitoteca-documents'

export default async function AdminPage() {
  const user = await requireAdmin()
  const result = await getFitotecaDocuments()

  return (
    <FitotecaAdmin
      email={user.email ?? ''}
      fitotecaDocuments={result.documents}
      totalDocuments={result.totalDocuments}
      documentsLoadFailed={result.hasError}
    />
  )
}
