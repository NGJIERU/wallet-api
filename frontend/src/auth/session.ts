export interface Session {
  token: string
  email: string
  /** Milliseconds since the epoch. */
  expiresAt: number
}

const KEY = 'wallet.session'

// sessionStorage: survives a page refresh, is gone when the tab closes.
export function loadSession(): Session | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Session | null
    if (s && typeof s.token === 'string' && s.expiresAt > Date.now()) return s
  } catch {
    // unreadable value: treat as logged out
  }
  sessionStorage.removeItem(KEY)
  return null
}

export function saveSession(session: Session | null) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session))
  else sessionStorage.removeItem(KEY)
}
