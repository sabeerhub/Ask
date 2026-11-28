import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { isAbusive } from '../../lib/badWords'
import { recordSend, secondsUntilNextSend } from '../../lib/rateLimit'
import { getSupabase, isConfigured, withTimeout } from '../../lib/supabase'

const MAX_CHARS = 500

type SendPageProps = {
  username: string
}

export default function SendPage({ username }: SendPageProps) {
  const [body, setBody] = useState('')
  const [profileId, setProfileId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function loadProfile() {
      const supabase = getSupabase()
      if (!supabase) {
        setLoading(false)
        return
      }
      try {
        const { data, error: fetchError } = await withTimeout(
          supabase
            .from('profiles')
            .select('id')
            .eq('username', username)
            .maybeSingle(),
        )
        if (cancelled) {
          return
        }
        if (fetchError || data === null) {
          setNotFound(true)
        } else {
          setProfileId(data.id)
        }
      } catch {
        if (!cancelled) {
          setNotFound(true)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    void loadProfile()
    setCooldown(secondsUntilNextSend())
    return () => {
      cancelled = true
    }
  }, [username])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const supabase = getSupabase()
    if (!supabase || profileId === null) {
      setError('Could not send right now. Please try again later.')
      return
    }
    const wait = secondsUntilNextSend()
    if (wait > 0) {
      setCooldown(wait)
      setError(`Please wait ${wait} seconds before sending again.`)
      return
    }
    const text = body.trim()
    if (text.length === 0) {
      setError('Write something first.')
      return
    }
    if (text.length > MAX_CHARS) {
      setError(`Keep it under ${MAX_CHARS} characters.`)
      return
    }
    if (isAbusive(text)) {
      setError('That message is not allowed. Please write something kind.')
      return
    }
    setBusy(true)
    try {
      const { error: insertError } = await withTimeout(
        supabase.from('messages').insert({ body: text, profile_id: profileId }),
      )
      if (insertError) {
        setError('Could not send your message. Please try again.')
        return
      }
      recordSend()
      setSent(true)
      setBody('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (!isConfigured()) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <h1 className="page-title">Ask</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-grey">
          Ask is not set up yet. The site owner needs to add the Supabase
          details before anyone can send a message.
        </p>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <p className="text-[17px] text-grey">Loading</p>
      </main>
    )
  }

  if (notFound) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <h1 className="page-title">This link does not exist yet</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-grey">
          Check the spelling of the username, or ask the person for a fresh link.
        </p>
        <a href="/" className="btn-primary mt-10">
          Create your own link
        </a>
      </main>
    )
  }

  if (sent) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 text-center sm:py-24">
        <h1 className="page-title">Sent. Thank you.</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-grey">
          Your message was sent anonymously. {username} will see it in their
          inbox.
        </p>
        <a href="/" className="btn-primary mt-10">
          Create your own link
        </a>
        {cooldown > 0 && (
          <p className="mt-6 text-[15px] text-grey">
            You can send another message in 30 seconds.
          </p>
        )}
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
      <h1 className="page-title">Ask {username} anything</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-grey">
        Your name is never shown. Write honestly, and keep it kind.
      </p>

      <form onSubmit={handleSubmit} className="mt-10 space-y-6">
        <div>
          <label className="label" htmlFor="message">
            Your message
          </label>
          <textarea
            id="message"
            required
            rows={6}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={MAX_CHARS}
            className="field"
            placeholder="Type your question here"
          />
          <p className="mt-3 text-right text-[15px] text-grey">
            {body.length}/{MAX_CHARS}
          </p>
        </div>

        {error !== null && (
          <p role="alert" className="text-[15px] text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? 'Sending' : 'Send anonymously'}
        </button>
        <p className="text-center text-[15px] text-grey">
          One message every 30 seconds. Abusive messages are blocked.
        </p>
      </form>
    </main>
  )
}
