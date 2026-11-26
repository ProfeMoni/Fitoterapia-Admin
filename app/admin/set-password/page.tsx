import { redirect } from 'next/navigation'
import { Leaf } from 'lucide-react'
import SetPasswordForm from '@/app/admin/set-password/set-password-form'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function SetInitialPasswordPage() {
  if (!getSupabaseConfig()) redirect('/admin/login?error=configuration')

  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) redirect('/admin/login?error=invitation')

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="password-title">
        <div className="login-brand">
          <span className="login-brand-mark"><Leaf size={19} strokeWidth={1.8} /></span>
          <span className="login-brand-copy"><strong>fitoteca</strong><small>ADMINISTRACIÓN</small></span>
        </div>

        <div className="login-heading">
          <p className="login-eyebrow">INVITACIÓN A FITOTECA</p>
          <h1 id="password-title">Crea tu contraseña</h1>
          <p>Elige una contraseña para completar la activación de tu cuenta.</p>
        </div>

        <p className="password-guidance">Usa al menos 12 caracteres. Esta contraseña protegerá tu acceso personal.</p>
        <SetPasswordForm />
        <p className="login-footnote">El acceso al panel sigue restringido a cuentas autorizadas.</p>
      </section>
    </main>
  )
}
