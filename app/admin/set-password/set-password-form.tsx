'use client'

import { useActionState } from 'react'
import { ArrowRight } from 'lucide-react'
import { setInitialPasswordAction } from '@/app/admin/set-password/actions'

export default function SetPasswordForm() {
  const [state, formAction, pending] = useActionState(setInitialPasswordAction, { error: null })

  return (
    <form action={formAction} className="login-form">
      <label className="login-field" htmlFor="password">
        <span>Nueva contraseña</span>
        <input
          autoComplete="new-password"
          id="password"
          minLength={12}
          name="password"
          required
          type="password"
        />
      </label>
      <label className="login-field" htmlFor="passwordConfirmation">
        <span>Confirma la contraseña</span>
        <input
          autoComplete="new-password"
          id="passwordConfirmation"
          minLength={12}
          name="passwordConfirmation"
          required
          type="password"
        />
      </label>
      {state.error && <p className="login-error" role="alert">{state.error}</p>}
      <button
        aria-busy={pending}
        className="button button-primary login-submit"
        disabled={pending}
        type="submit"
      >
        {pending ? 'Guardando…' : 'Guardar contraseña'}
        {!pending && <ArrowRight size={16} aria-hidden="true" />}
      </button>
    </form>
  )
}
