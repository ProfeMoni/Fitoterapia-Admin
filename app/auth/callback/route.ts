import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function redirectToLogin(request: NextRequest, error: 'configuration' | 'invitation') {
  const destination = new URL('/admin/login', request.url)
  destination.searchParams.set('error', error)

  const response = NextResponse.redirect(destination, 303)
  response.headers.set('Cache-Control', 'no-store')
  response.headers.set('Referrer-Policy', 'no-referrer')
  return response
}

function redirectToPasswordSetup(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/admin/set-password', request.url), 303)
  response.headers.set('Cache-Control', 'no-store')
  response.headers.set('Referrer-Policy', 'no-referrer')
  return response
}

export async function GET(request: NextRequest) {
  if (!getSupabaseConfig()) return redirectToLogin(request, 'configuration')

  const searchParams = request.nextUrl.searchParams
  const codes = searchParams.getAll('code')
  const tokenHashes = searchParams.getAll('token_hash')
  const types = searchParams.getAll('type')
  const isPkceInvite =
    codes.length === 1 &&
    codes[0].trim().length > 0 &&
    tokenHashes.length === 0 &&
    types.length <= 1 &&
    (types.length === 0 || types[0] === 'invite')
  const isTokenHashInvite =
    codes.length === 0 &&
    tokenHashes.length === 1 &&
    tokenHashes[0].trim().length > 0 &&
    types.length === 1 &&
    types[0] === 'invite'

  if (searchParams.has('error') || searchParams.has('error_code') || (!isPkceInvite && !isTokenHashInvite)) {
    return redirectToLogin(request, 'invitation')
  }

  try {
    const supabase = await createClient()
    const { data, error } = isPkceInvite
      ? await supabase.auth.exchangeCodeForSession(codes[0])
      : await supabase.auth.verifyOtp({ token_hash: tokenHashes[0], type: 'invite' })

    if (error || !data.session) return redirectToLogin(request, 'invitation')

    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) {
      await supabase.auth.signOut()
      return redirectToLogin(request, 'invitation')
    }

    return redirectToPasswordSetup(request)
  } catch {
    return redirectToLogin(request, 'invitation')
  }
}
