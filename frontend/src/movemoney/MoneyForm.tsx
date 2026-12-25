import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { Account } from '../dashboard/queries'
import { decimalsOf, formatMoney, MAX_AMOUNT, parseMoney } from '../money'
import { errorBox, input, primaryButton, secondaryButton } from '../styles'
import { newIdempotencyKey, type Draft, type Kind, type Operation } from './operation'
import StepTitle from './StepTitle'

const TITLES: Record<Kind, string> = { deposit: 'Deposit', withdraw: 'Withdraw', transfer: 'Transfer' }

interface Props {
  kind: Kind
  accounts: Account[]
  initial: Draft
  onContinue: (draft: Draft, operation: Operation) => void
}

export default function MoneyForm({ kind, accounts, initial, onContinue }: Props) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const account = accounts.find((a) => a.id === draft.accountId) ?? accounts[0]
  const decimals = decimalsOf(account.currency)

  function submit(event: FormEvent) {
    event.preventDefault()
    const operation = check()
    if (typeof operation === 'string') setError(operation)
    else onContinue({ ...draft, accountId: account.id }, operation)
  }

  /** Returns the operation to confirm, or the message to show. */
  function check(): Operation | string {
    let toAccountId: number | undefined
    if (kind === 'transfer') {
      const text = draft.toAccountId.trim()
      toAccountId = Number(text)
      if (!/^\d{1,15}$/.test(text) || toAccountId === 0) return 'Enter the account ID as a number, for example 12.'
      if (accounts.some((a) => a.id === toAccountId)) {
        // One account per currency and no exchange, so two accounts of one user can never match.
        return `Account ${toAccountId} is your own. You can only transfer to someone else's ${account.currency} account.`
      }
    }
    const amount = parseMoney(draft.amount, account.currency)
    if (amount === null) {
      return decimals === 0
        ? `Enter a whole amount. ${account.currency} has no decimals.`
        : `Enter an amount with up to ${decimals} decimals, for example ${(25).toFixed(decimals)}.`
    }
    if (amount === 0) return 'Enter an amount above zero.'
    if (amount > MAX_AMOUNT) return `The most you can move at once is ${formatMoney(MAX_AMOUNT, account.currency)}.`
    if (kind !== 'deposit' && amount > account.balance) {
      return `You have ${formatMoney(account.balance, account.currency)} in this account.`
    }
    return { kind, account, toAccountId, amount, idempotencyKey: newIdempotencyKey() }
  }

  return (
    <>
      <StepTitle>{TITLES[kind]}</StepTitle>
      {kind === 'deposit' && <p className="mt-2 text-stone-600">This is demo money. No real bank is involved.</p>}

      <form onSubmit={submit} noValidate className="mt-6 space-y-5">
        <div>
          <label htmlFor="account" className="text-sm font-medium">
            {kind === 'deposit' ? 'To account' : 'From account'}
          </label>
          <select
            id="account"
            value={account.id}
            onChange={(e) => setDraft({ ...draft, accountId: Number(e.target.value) })}
            className={input}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.currency} account (ID {a.id}): {formatMoney(a.balance, a.currency)}
              </option>
            ))}
          </select>
        </div>

        {kind === 'transfer' && (
          <div>
            <label htmlFor="to" className="text-sm font-medium">
              To account ID
            </label>
            <input
              id="to"
              inputMode="numeric"
              autoComplete="off"
              value={draft.toAccountId}
              onChange={(e) => setDraft({ ...draft, toAccountId: e.target.value })}
              aria-describedby="to-hint"
              className={input}
            />
            <p id="to-hint" className="mt-1.5 text-sm text-stone-600">
              Ask the other person for the ID of their {account.currency} account. It is on their dashboard.
            </p>
          </div>
        )}

        <div>
          <label htmlFor="amount" className="text-sm font-medium">
            Amount in {account.currency}
          </label>
          <input
            id="amount"
            inputMode={decimals === 0 ? 'numeric' : 'decimal'}
            autoComplete="off"
            placeholder={(0).toFixed(decimals)}
            value={draft.amount}
            onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
            className={input}
          />
        </div>

        {error && (
          <p role="alert" className={errorBox}>
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Link to={`/?account=${account.id}`} className={secondaryButton}>
            Cancel
          </Link>
          <button type="submit" className={primaryButton}>
            Continue
          </button>
        </div>
      </form>
    </>
  )
}
