/**
 * Small first-pass block list for obvious abuse. This is a client-side
 * courtesy check only: it must never be the only defence. Server-side
 * filtering (a Firebase Cloud Function or a Firestore Rules check) is a v2 gap,
 * see README.md.
 */
const BLOCKED_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'bastard',
  'dick',
  'pussy',
  'cunt',
  'whore',
  'slut',
  'porn',
  'sex',
  'kill yourself',
  'kys',
  'die',
  'hate you',
]

export function containsBlockedWord(text: string): boolean {
  const lower = text.toLowerCase()
  return BLOCKED_WORDS.some((word) => lower.includes(word))
}

export function isAbusive(text: string): boolean {
  return containsBlockedWord(text)
}
