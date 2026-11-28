import { useCallback, useEffect, useState } from 'react'
import { getSupabase, withTimeout } from '../../lib/supabase'
import type { Message, Profile } from '../../lib/supabase'
import { generateShareCard } from '../../lib/shareCard'

const REPLY_MAX = 500

type InboxPageProps = {
  userId: string
}

type ShareTarget = 'Instagram' | 'WhatsApp' | 'Facebook'

function formatDate(value: string): string {
  const date = new Date(value)
  return date.toLocaleString(undefined, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
  })
}

function shareNote(target: ShareTarget): string {
  if (target === 'Instagram') {
    return 'Download the image, then post it to your story or feed.'
  }
  if (target === 'WhatsApp') {
    return 'Download the image, then send it in a chat or post it to your status.'
  }
  return 'Download the image, then post it.'
}

export default function InboxPage({ userId }: InboxPageProps) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [replyOpen, setReplyOpen] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [replyBusy, setReplyBusy] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)

  const [shareOpen, setShareOpen] = useState(false)
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null)
  const [cardUrl, setCardUrl] = useState<string | null>(null)
  const [cardBlob, setCardBlob] = useState<Blob | null>(null)
  const [cardBusy, setCardBusy] = useState(false)
  const [cardError, setCardError] = useState<string | null>(null)
  const [cardCopied, setCardCopied] = useState(false)

  const load = useCallback(async () => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }
    try {
      const { data: profileData, error: profileError } = await withTimeout(
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      )
      if (profileError || profileData === null) {
        setError('Could not open your inbox. Please sign in again.')
        return
      }
      setProfile(profileData)
      const { data: messageData, error: messageError } = await withTimeout(
        supabase
          .from('messages')
          .select('*')
          .eq('profile_id', userId)
          .order('created_at', { ascending: false }),
      )
      if (messageError) {
        setError('Could not load your messages. Please try again.')
        return
      }
      setMessages(messageData ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

  async function markRead(id: string) {
    const supabase = getSupabase()
    if (!supabase) {
      return
    }
    setMessages((current) =>
      current.map((message) =>
        message.id === id ? { ...message, is_read: true } : message,
      ),
    )
    const { error: updateError } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('id', id)
    if (updateError) {
      void load()
    }
  }

  async function deleteMessage(id: string) {
    const confirmed = window.confirm('Delete this message? You cannot get it back.')
    if (!confirmed) {
      return
    }
    const supabase = getSupabase()
    if (!supabase) {
      return
    }
    setMessages((current) => current.filter((message) => message.id !== id))
    setSelectedId((current) => (current === id ? null : current))
    const { error: deleteError } = await supabase
      .from('messages')
      .delete()
      .eq('id', id)
    if (deleteError) {
      setError('Could not delete that message. Please try again.')
      void load()
    }
  }

  async function copyLink() {
    if (profile === null) {
      return
    }
    const link = `${window.location.origin}/u/${profile.username}`
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy the link. Long press the link below to copy it.')
    }
  }

  function openMessage(message: Message) {
    setSelectedId(message.id)
    setReplyText(message.reply ?? '')
    setReplyOpen(false)
    setReplyError(null)
    setShareOpen(false)
    setShareTarget(null)
    setCardError(null)
    if (cardUrl !== null) {
      URL.revokeObjectURL(cardUrl)
    }
    setCardUrl(null)
    setCardBlob(null)
    if (!message.is_read) {
      void markRead(message.id)
    }
  }

  function closeMessage() {
    setSelectedId(null)
    setReplyOpen(false)
    setShareOpen(false)
    setShareTarget(null)
    if (cardUrl !== null) {
      URL.revokeObjectURL(cardUrl)
    }
    setCardUrl(null)
    setCardBlob(null)
  }

  async function saveReply(message: Message) {
    const text = replyText.trim()
    if (text.length === 0) {
      setReplyError('Write your reply first.')
      return
    }
    if (text.length > REPLY_MAX) {
      setReplyError(`Keep your reply under ${REPLY_MAX} characters.`)
      return
    }
    const supabase = getSupabase()
    if (!supabase) {
      setReplyError('Could not save your reply. Please try again.')
      return
    }
    setReplyBusy(true)
    setReplyError(null)
    try {
      const { error: updateError } = await withTimeout(
        supabase.from('messages').update({ reply: text }).eq('id', message.id),
      )
      if (updateError) {
        setReplyError('Could not save your reply. Please try again.')
        return
      }
      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? { ...item, reply: text } : item,
        ),
      )
      setReplyOpen(false)
      setShareOpen(true)
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Could not save your reply. Please try again.')
    } finally {
      setReplyBusy(false)
    }
  }

  async function makeCard(target: ShareTarget, message: Message) {
    if (profile === null || message.reply === null) {
      return
    }
    setShareTarget(target)
    setCardBusy(true)
    setCardError(null)
    try {
      const card = await generateShareCard({
        question: message.body,
        reply: message.reply,
        username: profile.username,
      })
      if (cardUrl !== null) {
        URL.revokeObjectURL(cardUrl)
      }
      setCardUrl(card.url)
      setCardBlob(card.blob)
    } catch (err) {
      setCardError(err instanceof Error ? err.message : 'Could not make the share card. Please try again.')
    } finally {
      setCardBusy(false)
    }
  }

  function downloadCard() {
    if (cardUrl === null) {
      return
    }
    const link = document.createElement('a')
    link.href = cardUrl
    link.download = 'ask-reply.png'
    link.click()
  }

  async function shareCardFile() {
    if (cardBlob === null) {
      return
    }
    const file = new File([cardBlob], 'ask-reply.png', { type: 'image/png' })
    if (
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({ files: [file] })
      } catch {
        // The user closed the share sheet. Nothing to show.
      }
      return
    }
    setCardError('Sharing is not available in this browser. Download the image instead.')
  }

  async function copyCardLink() {
    if (profile === null) {
      return
    }
    const link = `${window.location.origin}/u/${profile.username}`
    try {
      await navigator.clipboard.writeText(link)
      setCardCopied(true)
      window.setTimeout(() => setCardCopied(false), 2000)
    } catch {
      setCardError('Could not copy the link.')
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <p className="text-[17px] text-grey">Loading your inbox</p>
      </main>
    )
  }

  if (profile === null) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <h1 className="page-title">Pick a username first</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-grey">
          You need a username before you can open your inbox.
        </p>
        <a href="/claim" className="btn-primary mt-10">
          Pick my username
        </a>
      </main>
    )
  }

  const link = `${window.location.origin}/u/${profile.username}`
  const shareText = `Ask me anything, anonymously: ${link}`
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`
  const selected = messages.find((message) => message.id === selectedId) ?? null
  const unreadCount = messages.filter((message) => !message.is_read).length

  if (selected !== null) {
    return (
      <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
        <button
          type="button"
          onClick={closeMessage}
          className="text-[17px] font-medium text-violet"
        >
          Back to inbox
        </button>

        <p className="mt-10 text-[15px] text-grey">
          Anonymous, {formatDate(selected.created_at)}
        </p>
        <p className="mt-4 whitespace-pre-wrap text-[22px] font-medium leading-snug text-ink">
          {selected.body}
        </p>

        <div className="mt-6 flex gap-6">
          {!selected.is_read && (
            <button
              type="button"
              onClick={() => void markRead(selected.id)}
              className="text-[15px] font-medium text-violet"
            >
              Mark read
            </button>
          )}
          <button
            type="button"
            onClick={() => void deleteMessage(selected.id)}
            className="text-[15px] font-medium text-red-600"
          >
            Delete
          </button>
        </div>

        <section className="mt-12 border-t border-line pt-10">
          {selected.reply === null || replyOpen ? (
            <>
              <label className="label" htmlFor="reply">
                Your reply
              </label>
              <textarea
                id="reply"
                rows={5}
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                maxLength={REPLY_MAX}
                className="field"
                placeholder="Type your answer here"
              />
              <p className="mt-3 text-right text-[15px] text-grey">
                {replyText.length}/{REPLY_MAX}
              </p>
              {replyError !== null && (
                <p role="alert" className="mt-3 text-[15px] text-red-700">
                  {replyError}
                </p>
              )}
              <button
                type="button"
                disabled={replyBusy}
                onClick={() => void saveReply(selected)}
                className="btn-primary mt-6"
              >
                {replyBusy ? 'Sending' : 'Send reply'}
              </button>
              {selected.reply !== null && (
                <button
                  type="button"
                  onClick={() => setReplyOpen(false)}
                  className="mt-6 w-full text-center text-[17px] font-medium text-grey"
                >
                  Cancel
                </button>
              )}
            </>
          ) : (
            <>
              <p className="text-[15px] text-grey">Your reply</p>
              <p className="mt-3 whitespace-pre-wrap text-[17px] font-medium leading-relaxed text-violet">
                {selected.reply}
              </p>
              <button
                type="button"
                onClick={() => {
                  setReplyText(selected.reply ?? '')
                  setReplyOpen(true)
                }}
                className="mt-6 text-[15px] font-medium text-violet"
              >
                Edit reply
              </button>
            </>
          )}
        </section>

        {selected.reply !== null && !replyOpen && (
          <section className="mt-12 border-t border-line pt-10">
            <h2 className="section-title">Share</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-grey">
              Share your reply as a card.
            </p>
            {!shareOpen ? (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="btn-primary mt-8"
              >
                Share
              </button>
            ) : (
              <>
                <div className="mt-8">
                  {(['Instagram', 'WhatsApp', 'Facebook'] as ShareTarget[]).map(
                    (target) => (
                      <button
                        key={target}
                        type="button"
                        disabled={cardBusy}
                        onClick={() => void makeCard(target, selected)}
                        className="flex min-h-[56px] w-full items-center justify-between border-b border-line py-4 text-left text-[17px] text-ink disabled:opacity-50"
                      >
                        <span>
                          {target}
                          {shareTarget === target && cardBusy ? ' (making card)' : ''}
                        </span>
                        <span className="text-[20px] text-grey">›</span>
                      </button>
                    ),
                  )}
                </div>
                {cardError !== null && (
                  <p role="alert" className="mt-6 text-[15px] text-red-700">
                    {cardError}
                  </p>
                )}
                {shareTarget !== null && cardUrl !== null && (
                  <div className="mt-10">
                    <img
                      src={cardUrl}
                      alt="Share card with your reply"
                      className="w-full rounded-[14px] border border-line"
                    />
                    <p className="mt-6 text-[15px] leading-relaxed text-grey">
                      {shareNote(shareTarget)}
                    </p>
                    <button
                      type="button"
                      onClick={downloadCard}
                      className="btn-primary mt-6"
                    >
                      Download PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => void shareCardFile()}
                      className="btn-secondary mt-3"
                    >
                      Share
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyCardLink()}
                      className="mt-6 w-full text-center text-[17px] font-medium text-violet"
                    >
                      {cardCopied ? 'Link copied' : 'Copy my link'}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-[480px] px-6 py-16 sm:py-24">
      <h1 className="page-title">Your inbox</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-grey">
        {messages.length === 0
          ? 'No messages yet. Share your link to get your first question.'
          : `${unreadCount} unread of ${messages.length} messages.`}
      </p>

      <section className="mt-12 border-t border-line pt-10">
        <h2 className="section-title">Your link</h2>
        <p className="mt-4 break-all text-[17px] font-medium text-violet">{link}</p>
        <button
          type="button"
          onClick={() => void copyLink()}
          className="btn-primary mt-6"
        >
          {copied ? 'Copied' : 'Copy my link'}
        </button>
        <div className="mt-4">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[56px] items-center justify-between border-b border-line py-4 text-[17px] text-ink"
          >
            <span>Share on WhatsApp</span>
            <span className="text-[20px] text-grey">›</span>
          </a>
          <button
            type="button"
            onClick={() => void copyLink()}
            className="flex min-h-[56px] w-full items-center justify-between border-b border-line py-4 text-left text-[17px] text-ink"
          >
            <span>Share on Instagram</span>
            <span className="text-[20px] text-grey">›</span>
          </button>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-grey">
          Instagram has no direct share link. Copy the link, then paste it in
          your story or bio.
        </p>
      </section>

      {error !== null && (
        <p role="alert" className="mt-10 text-[15px] text-red-700">
          {error}
        </p>
      )}

      <section className="mt-12 border-t border-line pt-10">
        <h2 className="section-title">Messages</h2>
        {messages.length === 0 ? (
          <p className="py-12 text-center text-[17px] leading-relaxed text-grey">
            Nothing here yet. Your questions will show up here, newest first.
          </p>
        ) : (
          <div className="mt-2">
            {messages.map((message) => (
              <button
                key={message.id}
                type="button"
                onClick={() => openMessage(message)}
                className="flex w-full gap-3 border-b border-line py-5 text-left"
              >
                {!message.is_read ? (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-violet" aria-label="Unread" />
                ) : (
                  <span className="mt-2 h-2 w-2 shrink-0" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] leading-snug text-ink">
                    {message.body}
                  </span>
                  <span className="mt-2 block text-[15px] text-grey">
                    {formatDate(message.created_at)}
                    {message.reply !== null ? '  Replied' : ''}
                  </span>
                </span>
                <span className="shrink-0 text-[20px] text-grey">›</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
