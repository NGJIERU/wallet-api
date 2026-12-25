import { Link, useSearchParams } from 'react-router'
import { useAccounts, useHistory, type Account } from '../dashboard/queries'
import LoadError from '../LoadError'
import { input, secondaryButton } from '../styles'
import TransactionList from './TransactionList'

export default function HistoryPage() {
  const accounts = useAccounts()
  const [params, setParams] = useSearchParams()

  if (accounts.isPending) return <p className="text-stone-600">Loading your accounts…</p>
  if (!accounts.data) return <LoadError message={accounts.error.message} onRetry={() => accounts.refetch()} />

  const list = accounts.data
  const selected = list.find((a) => String(a.id) === params.get('account')) ?? list[0]

  return (
    <div className="mx-auto max-w-2xl">
      <Link to={selected ? `/?account=${selected.id}` : '/'} className="font-medium text-emerald-800 underline">
        Dashboard
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">Transaction history</h1>
      {selected ? (
        <>
          <label htmlFor="account" className="mt-5 block text-sm font-medium">
            Account
          </label>
          <select
            id="account"
            value={selected.id}
            onChange={(e) => setParams({ account: e.target.value }, { replace: true })}
            className={input}
          >
            {list.map((a) => (
              <option key={a.id} value={a.id}>
                {a.currency} account (ID {a.id})
              </option>
            ))}
          </select>
          <History key={selected.id} account={selected} />
        </>
      ) : (
        <p className="mt-2 text-stone-600">You have no accounts yet.</p>
      )}
    </div>
  )
}

function History({ account }: { account: Account }) {
  const history = useHistory(account.id)
  const items = history.data?.pages.flatMap((page) => page.items) ?? []

  if (history.isPending) return <p className="mt-6 text-stone-600">Loading transactions…</p>

  return (
    <div className="mt-6">
      {history.data && items.length === 0 && <p className="text-stone-600">No transactions yet.</p>}
      {items.length > 0 && <TransactionList items={items} />}
      {history.error && (
        <LoadError
          message={history.error.message}
          onRetry={() => (history.isFetchNextPageError ? history.fetchNextPage() : history.refetch())}
        />
      )}
      {history.hasNextPage && !history.error && (
        <button
          type="button"
          onClick={() => history.fetchNextPage()}
          disabled={history.isFetchingNextPage}
          className={`mt-5 w-full ${secondaryButton}`}
        >
          {history.isFetchingNextPage ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  )
}
