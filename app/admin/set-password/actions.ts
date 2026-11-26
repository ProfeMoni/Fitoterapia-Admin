'use server'

import { redirect } from 'next/navigation'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export type SetPasswordActionState = { error: string | null }

const minimumPasswordLength = 12

export async function setInitialPasswordAction(
  _previousState: SetPasswordActionState,
  formData: FormData,
): Promise<SetPasswordActionState> {
  const password = formData.get('password')
  const passwordConfirmation = formData.get('passwordConfirmation')

  if (typeof password !== 'string' || typeof passwordConfirmation !== 'string') {
    return { error: 'Ingresa y confirma tu contraseña.' }
  }

  if (password.length < minimumPasswordLength) {
    return { error: `La contraseña debe tener al menos ${minimumPasswordLength} caracteres.` }
  }

  if (password !== passwordConfirmation) {
    return { error: 'Las contraseñas no coinciden.' }
  }

  if (!getSupabaseConfig()) redirect('/admin/login?error=configuration')

  const supabase = await createClient()
  const { data: currentUserData, error: currentUserError } = await supabase.auth.getUser()

  if (currentUserError || !currentUserData.user) {
    redirect('/admin/login?error=invitation')
  }

  const { error: updateError } = await supabase.auth.updateUser({ password })
  if (updateError) {
    return { error: 'No se pudo actualizar la contraseña. Revisa los requisitos e inténtalo de nuevo.' }
  }

  const { data: updatedUserData, error: updatedUserError } = await supabase.auth.getUser()
  if (updatedUserError || !updatedUserData.user) {
    await supabase.auth.signOut()
    redirect('/admin/login?error=invitation')
  }

  if (updatedUserData.user.app_metadata?.role !== 'admin') {
    await supabase.auth.signOut()
    redirect('/admin/login?error=forbidden')
  }

  redirect('/admin')
}
