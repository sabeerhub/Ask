import { useState } from 'react'
import type { FormEvent } from 'react'
import { getSupabase, isConfigured, withTimeout } from '../../lib/supabase'

type Mode = 'signin' | 'signup'

function friendlyError(message: string): string {
  if (message.includes('Invalid login credentials')) {
    return 'That email or password is not right. Please try again.'
  }
  if (message.includes('already registered')) {
    return 'That email already has an account. Try signing in instead.'
  }
  if (message.includes('Password should be')) {
    return 'Password needs at least 6 characters.'
  }
  return message
}

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    const supabase = getSupabase()
    if (!supabase) {
      setError('Ask is not set up yet. The site owner needs to add the Supabase details.')
      return
    }
    if (password.length < 6) {
      setError('Password needs at least 6 characters.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await withTimeout(
          supabase.auth.signUp({ email, password }),
        )
        if (signUpError) {
          setError(friendlyError(signUpError.message))
          return
        }
        if (data.session) {
          window.location.assign('/claim')
          return
        }
        setNotice(
          'Account created. Please check your email to confirm, then sign in.',
        )
      } else {
        const { data, error: signInError } = await withTimeout(
          supabase.auth.signInWithPassword({ email, password }),
        )
        if (signInError) {
          setError(friendlyError(signInError.message))
          return
        }
        if (data.session) {
          window.location.assign('/inbox')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (!isConfigured()) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <h1 className="page-title">Sign in</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-grey">
          Ask is not set up yet. The site owner needs to add the Supabase
          details before anyone can sign in.
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
      <h1 className="page-title">
        {mode === 'signup' ? 'Create your account' : 'Welcome back'}
      </h1>
      <p className="mt-4 text-[17px] leading-relaxed text-grey">
        {mode === 'signup'
          ? 'One email and one password. Then pick your username.'
          : 'Sign in to open your inbox.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-10 space-y-6">
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="field"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="field"
            placeholder="At least 6 characters"
          />
        </div>

        {error !== null && (
          <p role="alert" className="text-[15px] text-red-700">
            {error}
          </p>
        )}
        {notice !== null && (
          <p className="text-[15px] text-grey">{notice}</p>
        )}

        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? 'Please wait' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === 'signup' ? 'signin' : 'signup')
          setError(null)
          setNotice(null)
        }}
        className="mt-8 w-full text-center text-[17px] font-medium text-violet"
      >
        {mode === 'signup'
          ? 'Already have an account? Sign in'
          : 'No account yet? Create one'}
      </button>
    </main>
  )
}
