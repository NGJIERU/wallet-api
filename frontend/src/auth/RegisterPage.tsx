import { Link, useNavigate } from 'react-router'
import { ApiError } from '../api'
import { useAuth } from './AuthContext'
import AuthForm from './AuthForm'

export default function RegisterPage() {
  const { register, login } = useAuth()
  const navigate = useNavigate()

  return (
    <AuthForm
      key="register"
      title="Register"
      button="Register"
      busyButton="Registering…"
      newPassword
      onSubmit={async (email, password) => {
        try {
          await register(email, password)
        } catch (e) {
          if (e instanceof ApiError && e.status === 409) {
            throw new Error('This email is already registered. Log in instead.')
          }
          if (e instanceof ApiError && e.status === 400) {
            throw new Error('Check your email address and password, then try again.')
          }
          throw e
        }
        try {
          await login(email, password)
        } catch {
          // The user exists now, so registering again would fail: continue on the login page.
          navigate('/login', { state: { registered: true } })
        }
      }}
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-emerald-800 underline">
            Log in
          </Link>
        </>
      }
    />
  )
}
