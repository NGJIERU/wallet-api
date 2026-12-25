import { Link, useSearchParams } from 'react-router'
import LoadError from '../LoadError'
import { formatMoney } from '../money'
import { primaryButton, secondaryButton } from '../styles'
import OpenAccountForm from './OpenAccountForm'
import { useAccounts } from './queries'
import RecentTransactions from './RecentTransactions'

export default function DashboardPage() {
  const accounts = useAccounts()
  // The selected account is in the address (/?account=3), so a refresh keeps it.
  const [params, setParams] = useSearchParams()
  const select = (id: number) => setParams({ account: String(id) }, { replace: true })

  if (accounts.isPending) return <p className="text-stone-600">Loading your accounts…</p>
  if (!accounts.data) return <LoadError message={accounts.error.message} onRetry={() => accounts.refetch()} />

  const list = accounts.data
  const selected = list.find((a) => String(a.id) === params.get('account')) ?? list[0]

  return (
    <>
      <h1 className="text-2xl font-semibold">Your accounts</h1>
      {accounts.error && <LoadError message={accounts.error.message} onRetry={() => accounts.refetch()} />}

      {list.length === 0 ? (
        <p className="mt-2 text-stone-600">You have no accounts yet. Pick a currency to open your first one.</p>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((account) => {
            const isSelected = account.id === selected.id
            return (
              <li key={account.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => select(account.id)}
                  className={`w-full rounded-xl border p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                    isSelected
                      ? 'border-emerald-800 bg-emerald-800 text-white'
                      : 'border-stone-300 bg-white hover:border-emerald-700'
                  }`}
                >
                  <span className="block text-sm">{account.currency} account</span>
                  <span className="mt-3 block text-2xl font-semibold break-words tabular-nums">
                    {formatMoney(account.balance, account.currency)}
                  </span>
                  <span className={`mt-3 block text-sm ${isSelected ? 'text-emerald-100' : 'text-stone-600'}`}>
                    Account ID {account.id}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {selected && (
        <nav aria-label="Move money" className="mt-5 grid grid-cols-3 gap-3 sm:flex">
          <Link to={`/transfer?account=${selected.id}`} className={primaryButton}>
            Transfer
          </Link>
          <Link to={`/deposit?account=${selected.id}`} className={secondaryButton}>
            Deposit
          </Link>
          <Link to={`/withdraw?account=${selected.id}`} className={secondaryButton}>
            Withdraw
          </Link>
        </nav>
      )}

      {selected && <RecentTransactions key={selected.id} account={selected} />}
      <OpenAccountForm taken={list.map((a) => a.currency)} onOpened={(account) => select(account.id)} />
    </>
  )
}
