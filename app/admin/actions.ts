'use server'

import { redirect } from 'next/navigation'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export type LoginActionState = { error: string | null }

export async function signInAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = formData.get('email')
  const password = formData.get('password')

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return { error: 'Ingresa tu correo y contraseña.' }
  }

  if (!getSupabaseConfig()) {
    return { error: 'La autenticación no está configurada en este entorno.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })

  if (error) {
    if (error.code === 'email_not_confirmed') {
      return { error: 'Confirma tu correo electrónico antes de iniciar sesión.' }
    }
    if (error.status === 429) {
      return { error: 'Demasiados intentos. Espera un momento y vuelve a intentarlo.' }
    }
    return { error: 'No se pudo iniciar sesión con esas credenciales.' }
  }

  const { data } = await supabase.auth.getUser()
  if (data.user?.app_metadata?.role !== 'admin') {
    await supabase.auth.signOut()
    return { error: 'No se pudo iniciar sesión con esas credenciales.' }
  }

  redirect('/admin')
}

export async function signOutAction() {
  if (!getSupabaseConfig()) redirect('/admin/login?error=configuration')

  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/admin/login?message=signed-out')
}
