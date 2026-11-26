import 'server-only'

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim()
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!url || !publishableKey) return null

  return { url, publishableKey }
}
