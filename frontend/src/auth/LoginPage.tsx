import { Link, useLocation } from 'react-router'
import { ApiError } from '../api'
import { useAuth } from './AuthContext'
import AuthForm from './AuthForm'

export default function LoginPage() {
  const { login, expired } = useAuth()
  const justRegistered = (useLocation().state as { registered?: boolean } | null)?.registered

  let notice: string | undefined
  if (justRegistered) notice = 'Your user is created. Please log in.'
  else if (expired) notice = 'Your session ended after 15 minutes. Please log in again.'

  return (
    <AuthForm
      key="login"
      title="Log in"
      button="Log in"
      busyButton="Logging in…"
      notice={notice}
      onSubmit={async (email, password) => {
        try {
          await login(email, password)
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) throw new Error('Wrong email or password.')
          throw e
        }
      }}
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-emerald-800 underline">
            Register
          </Link>
        </>
      }
    />
  )
}
