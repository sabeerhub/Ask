/**
 * Client-side send throttle: 1 message per 30 seconds per browser.
 * Stored in localStorage so a page reload does not reset it. This is a
 * courtesy limit only. A real server-side limit is a v2 gap, see README.md.
 */
const KEY = 'ask-last-send-at'
export const SEND_COOLDOWN_MS = 30_000

export function secondsUntilNextSend(now: number = Date.now()): number {
  const raw = localStorage.getItem(KEY)
  if (raw === null) {
    return 0
  }
  const last = Number(raw)
  if (!Number.isFinite(last)) {
    return 0
  }
  const remaining = Math.ceil((last + SEND_COOLDOWN_MS - now) / 1000)
  return Math.max(0, remaining)
}

export function recordSend(now: number = Date.now()): void {
  localStorage.setItem(KEY, String(now))
}
