import { useState } from 'react'
import type { FormEvent } from 'react'
import { isConfigured, signIn, signUp } from '../../lib/firebase'
import { PrimaryButton } from '../../components/AskButton'

type Mode = 'signin' | 'signup'

function friendlyError(error: unknown): string {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
  }
  const code = String((error as { code: unknown }).code)
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'That email or password is not right. Please try again.'
  }
  if (code === 'auth/email-already-in-use') {
    return 'That email already has an account. Try signing in instead.'
  }
  if (code === 'auth/weak-password') {
    return 'Password needs at least 6 characters.'
  }
  if (code === 'auth/invalid-email') {
    return 'That email does not look right. Please check it.'
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many tries. Please wait a little, then try again.'
  }
  return 'Something went wrong. Please try again.'
}

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!isConfigured()) {
      setError('Ask is not set up yet. The site owner needs to add the Firebase details.')
      return
    }
    if (password.length < 6) {
      setError('Password needs at least 6 characters.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        await signUp(email, password)
        window.location.assign('/claim')
      } else {
        await signIn(email, password)
        window.location.assign('/inbox')
      }
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  if (!isConfigured()) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <h1 className="page-title">Sign in</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-grey">
          Ask is not set up yet. The site owner needs to add the Firebase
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

        <PrimaryButton type="submit" disabled={busy}>
          {busy ? 'Please wait' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </PrimaryButton>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === 'signup' ? 'signin' : 'signup')
          setError(null)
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
