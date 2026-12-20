import { AlertTriangle, Lock } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { InputField } from '@/components/ui/InputField'
import { LogoMark } from '@/components/ui/Logo'
import { useAuth } from '@/lib/auth'
import { isSupabaseConfigured } from '@/lib/supabase'

export default function Login() {
  const { email: session, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = 'Admin sign in · AiSkills'
  }, [])

  if (session) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) return setError('Enter your email and password.')
    setBusy(true)
    setError('')
    try {
      await signIn(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wrong email or password. Try again.')
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main
      id="main"
      className="flex min-h-dvh items-center justify-center bg-page px-md py-2xl"
      style={{ backgroundImage: 'radial-gradient(50% 40% at 50% 0%, rgb(139 92 246 / calc(0.22 * var(--glow-strength))) 0%, transparent 100%)' }}
    >
      <form onSubmit={submit} noValidate className="flex w-full max-w-[416px] flex-col gap-md rounded-xl border border-line bg-surface p-xl">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="type-title text-primary">AiSkills</span>
        </div>
        <div className="flex flex-col gap-xs">
          <h1 className="type-h2 text-primary">Admin sign in</h1>
          <p className="type-body text-secondary">Only the site owner can sign in. Public sign-ups are turned off.</p>
        </div>
        {error && (
          <div role="alert" className="flex items-center gap-xs rounded-md bg-danger-bg px-sm py-2.5 type-body-sm text-danger">
            <AlertTriangle aria-hidden className="size-4 shrink-0" />
            {error}
          </div>
        )}
        <InputField label="Email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <InputField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          aria-invalid={error ? true : undefined}
          hint="Forgot it? Reset it from the Supabase dashboard."
        />
        <Button type="submit" icon={<Lock />} disabled={busy} className="w-full">
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
        {!isSupabaseConfigured && (
          <p className="type-caption text-muted">Demo mode: Supabase isn't connected, so any email and password signs you in. Changes are kept in memory and reset when you reload.</p>
        )}
      </form>
    </main>
  )
}
