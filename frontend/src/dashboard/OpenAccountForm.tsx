import type { FormEvent } from 'react'
import { errorBox, secondaryButton } from '../styles'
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
    <form onSubmit={submit} className="mt-10">
      <label htmlFor="currency" className="text-sm font-medium">
        Open a new account
      </label>
      <div className="mt-1.5 flex max-w-md flex-col gap-3 sm:flex-row">
        <select
          id="currency"
          name="currency"
          className="min-w-0 rounded-lg sm:flex-1 border border-stone-400 bg-white px-3 py-2.5 focus:outline-2 focus:outline-emerald-700"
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
          className={`shrink-0 ${secondaryButton}`}
        >
          {openAccount.isPending ? 'Opening…' : 'Open account'}
        </button>
      </div>
      {openAccount.error && (
        <p role="alert" className={`mt-3 max-w-md ${errorBox}`}>
          {openAccount.error.message}
        </p>
      )}
    </form>
  )
}
