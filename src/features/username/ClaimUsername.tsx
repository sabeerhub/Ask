import { useState } from 'react'
import type { FormEvent } from 'react'
import { claimUsername, isConfigured } from '../../lib/firebase'
import { isValidUsername, normalizeUsername, usernameError } from '../../lib/username'
import { PrimaryButton } from '../../components/AskButton'

type ClaimUsernameProps = {
  userId: string
}

export default function ClaimUsernamePage({ userId }: ClaimUsernameProps) {
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!isConfigured()) {
      setError('Ask is not set up yet. The site owner needs to add the Firebase details.')
      return
    }
    const value = normalizeUsername(username)
    const problem = usernameError(value)
    if (problem !== null) {
      setError(problem)
      return
    }
    setBusy(true)
    try {
      await claimUsername(userId, value)
      window.location.assign('/inbox')
    } catch (err) {
      setError(
        err instanceof Error && err.message === 'taken'
          ? 'That username is already taken. Try another one.'
          : 'Could not save that username. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  const preview = normalizeUsername(username)

  return (
    <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
      <h1 className="page-title">Pick your username</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-grey">
        This is the name in your link. Use 3 to 20 letters, numbers, or
        underscore. You cannot change it later in this version.
      </p>

      <form onSubmit={handleSubmit} className="mt-10 space-y-6">
        <div>
          <label className="label" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className="field"
            placeholder="yourname"
          />
          {preview.length > 0 && isValidUsername(preview) && (
            <p className="mt-3 text-[15px] text-grey">
              Your link will be /u/{preview}
            </p>
          )}
        </div>

        {username.length > 0 && !isValidUsername(username) && (
          <p className="text-[15px] text-grey">{usernameError(username)}</p>
        )}
        {error !== null && (
          <p role="alert" className="text-[15px] text-red-700">
            {error}
          </p>
        )}

        <PrimaryButton type="submit" disabled={busy}>
          {busy ? 'Please wait' : 'Claim my link'}
        </PrimaryButton>
      </form>
    </main>
  )
}
