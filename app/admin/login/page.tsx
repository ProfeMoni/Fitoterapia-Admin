import { Leaf } from 'lucide-react'
import LoginForm from '@/app/admin/login/login-form'

type LoginPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>
}

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const notice = params.error === 'configuration'
    ? 'La autenticación no está configurada en este entorno. Se requieren SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY.'
    : params.error === 'forbidden'
      ? 'Esta cuenta no tiene acceso de administración.'
      : params.message === 'signed-out'
        ? 'La sesión se cerró correctamente.'
        : null

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="login-brand-mark"><Leaf size={19} strokeWidth={1.8} /></span>
          <span className="login-brand-copy"><strong>fitoteca</strong><small>ADMINISTRACIÓN</small></span>
        </div>

        <div className="login-heading">
          <p className="login-eyebrow">ACCESO PRIVADO</p>
          <h1 id="login-title">Bienvenida de nuevo</h1>
          <p>Ingresa con la cuenta administradora de Fitoteca China.</p>
        </div>

        {notice && <p className="login-notice" role="status">{notice}</p>}
        <LoginForm />
        <p className="login-footnote">Acceso restringido a cuentas autorizadas.</p>
      </section>
    </main>
  )
}
