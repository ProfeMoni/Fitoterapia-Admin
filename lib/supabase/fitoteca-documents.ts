import 'server-only'

import type { FitotecaDocumentRecord } from '@/lib/fitoteca-document-types'
import { createAdminClient } from '@/lib/supabase/admin'

export async function getFitotecaDocuments() {
  try {
    const { data, error, count } = await createAdminClient()
      .from('fitoteca_documentos')
      .select('id,titulo,numero,total_paginas', { count: 'exact' })
      .order('numero', { ascending: true, nullsFirst: false })
      .order('id', { ascending: true })

    if (error) {
      console.error('[Fitoteca Admin] Failed to read fitoteca_documentos:', error.message)
      return { documents: [], totalDocuments: 0, hasError: true }
    }

    return {
      documents: (data ?? []) as FitotecaDocumentRecord[],
      totalDocuments: count ?? data?.length ?? 0,
      hasError: false,
    }
  } catch {
    console.error('[Fitoteca Admin] Supabase document configuration is unavailable.')
    return { documents: [], totalDocuments: 0, hasError: true }
  }
}
