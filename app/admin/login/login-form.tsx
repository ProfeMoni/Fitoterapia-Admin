'use client'

import { useActionState } from 'react'
import { ArrowRight } from 'lucide-react'
import { signInAction } from '@/app/admin/actions'

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(signInAction, { error: null })

  return (
    <form action={formAction} className="login-form">
      <label className="login-field" htmlFor="email">
        <span>Correo electrónico</span>
        <input
          autoComplete="email"
          id="email"
          name="email"
          placeholder="nombre@ejemplo.com"
          required
          type="email"
        />
      </label>
      <label className="login-field" htmlFor="password">
        <span>Contraseña</span>
        <input
          autoComplete="current-password"
          id="password"
          name="password"
          required
          type="password"
        />
      </label>
      {state.error && <p className="login-error" role="alert">{state.error}</p>}
      <button className="button button-primary login-submit" disabled={pending} type="submit">
        {pending ? 'Ingresando…' : 'Iniciar sesión'}
        {!pending && <ArrowRight size={16} aria-hidden="true" />}
      </button>
    </form>
  )
}
