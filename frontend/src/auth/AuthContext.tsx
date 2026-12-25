import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { request } from '../api'
import { loadSession, saveSession, type Session } from './session'

interface TokenResponse {
  accessToken: string
  tokenType: string
  expiresInSeconds: number
}

interface Auth {
  session: Session | null
  /** True after the 15-minute token ran out, so the login page can say why the user is back there. */
  expired: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(loadSession)
  const [expired, setExpired] = useState(false)

  const change = useCallback((next: Session | null, isExpired = false) => {
    saveSession(next)
    setSession(next)
    setExpired(isExpired)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await request<TokenResponse>('POST', '/auth/login', { email, password })
      change({ token: res.accessToken, email, expiresAt: Date.now() + res.expiresInSeconds * 1000 })
    },
    [change],
  )

  const register = useCallback(async (email: string, password: string) => {
    await request('POST', '/auth/register', { email, password })
  }, [])

  const logout = useCallback(() => change(null), [change])

  // The API has no refresh token: log out when the token ends.
  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => change(null, true), session.expiresAt - Date.now())
    return () => clearTimeout(timer)
  }, [session, change])

  return <AuthContext value={{ session, expired, login, register, logout }}>{children}</AuthContext>
}
