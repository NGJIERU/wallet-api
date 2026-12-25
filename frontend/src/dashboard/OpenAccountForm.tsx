import type { FormEvent } from 'react'
import { useOpenAccount, type Account } from './queries'

// The API accepts every ISO 4217 code; this is a short list to choose from.
const CURRENCIES = ['MYR', 'SGD', 'USD', 'EUR', 'GBP', 'AUD', 'JPY', 'CNY', 'HKD', 'THB', 'IDR']
const names = new Intl.DisplayNames('en', { type: 'currency' })

interface Props {
  /** Currencies the user already has: the API allows one account per currency. */
  taken: string[]
  onOpened: (account: Account) => void
}

export default function OpenAccountForm({ taken, onOpened }: Props) {
  const openAccount = useOpenAccount()
  const available = CURRENCIES.filter((c) => !taken.includes(c))
  if (available.length === 0) return null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const currency = String(new FormData(event.currentTarget).get('currency'))
    openAccount.mutate(currency, { onSuccess: onOpened })
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <label htmlFor="currency" className="text-sm font-medium">
        Open a new account
      </label>
      <div className="mt-1.5 flex max-w-md gap-3">
        <select
          id="currency"
          name="currency"
          className="min-w-0 flex-1 rounded-lg border border-stone-400 bg-white px-3 py-2.5 focus:outline-2 focus:outline-emerald-700"
        >
          {available.map((c) => (
            <option key={c} value={c}>
              {c} – {names.of(c)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={openAccount.isPending}
          className="shrink-0 rounded-lg border border-emerald-800 px-4 py-2.5 font-medium text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60"
        >
          {openAccount.isPending ? 'Opening…' : 'Open account'}
        </button>
      </div>
      {openAccount.error && (
        <p role="alert" className="mt-3 max-w-md rounded-lg bg-red-100 px-3 py-2.5 text-sm text-red-900">
          {openAccount.error.message}
        </p>
      )}
    </form>
  )
}
