import { useState, type FormEvent, type ReactNode } from 'react'

interface Props {
  title: string
  button: string
  busyButton: string
  notice?: string
  newPassword?: boolean
  /** Throw an Error to show its message above the button. */
  onSubmit: (email: string, password: string) => Promise<void>
  footer: ReactNode
}

const inputClass =
  'mt-1.5 w-full rounded-lg border border-stone-400 bg-white px-3 py-2.5 text-base focus:border-emerald-700 focus:outline-2 focus:outline-emerald-700'

/** The email and password screen shared by login and register. */
export default function AuthForm({ title, button, busyButton, notice, newPassword, onSubmit, footer }: Props) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim().toLowerCase()
    const password = String(form.get('password'))

    // Same limits as RegisterRequest in the API.
    if (newPassword && (password.length < 8 || password.length > 72)) {
      setError('Use a password with 8 to 72 characters.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await onSubmit(email, password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-2">
      <aside className="bg-emerald-900 px-6 py-6 text-white md:flex md:flex-col md:justify-between md:p-12">
        <p className="text-lg font-semibold">Wallet</p>
        <p className="hidden max-w-sm text-4xl leading-tight font-semibold md:block">
          Your balances and transfers in one place.
        </p>
        <p className="mt-1 text-sm text-emerald-100">
          Demo project. Not a bank, no real money. Please don't use your real email or password.
        </p>
      </aside>

      <main className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {notice && (
            <p role="status" className="mt-4 rounded-lg bg-amber-100 px-3 py-2.5 text-sm text-amber-950">
              {notice}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                maxLength={254}
                required
                className={inputClass}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label="Show password"
                  onClick={() => setShowPassword(!showPassword)}
                  className="rounded px-1 text-sm font-medium text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-700"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={newPassword ? 'new-password' : 'current-password'}
                aria-describedby={newPassword ? 'password-hint' : undefined}
                required
                className={inputClass}
              />
              {newPassword && (
                <p id="password-hint" className="mt-1.5 text-sm text-stone-600">
                  8 to 72 characters
                </p>
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-100 px-3 py-2.5 text-sm text-red-900">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-emerald-800 px-4 py-3 font-medium text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60"
            >
              {busy ? busyButton : button}
            </button>
          </form>

          <p className="mt-6 text-sm text-stone-600">{footer}</p>
        </div>
      </main>
    </div>
  )
}
