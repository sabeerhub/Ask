const USERNAME_RE = /^[a-z0-9_]{3,20}$/

/** Lowercase and trim a raw username so stored values are always canonical. */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase()
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_RE.test(normalizeUsername(raw))
}

export function usernameError(raw: string): string | null {
  const value = normalizeUsername(raw)
  if (value.length < 3) {
    return 'Username needs at least 3 characters.'
  }
  if (value.length > 20) {
    return 'Username can be at most 20 characters.'
  }
  if (!USERNAME_RE.test(value)) {
    return 'Use only letters, numbers and underscore.'
  }
  return null
}
