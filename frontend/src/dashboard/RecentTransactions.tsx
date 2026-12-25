import { Link } from 'react-router'
import TransactionList from '../history/TransactionList'
import LoadError from '../LoadError'
import { useRecentTransactions, type Account } from './queries'

export default function RecentTransactions({ account }: { account: Account }) {
  const recent = useRecentTransactions(account.id)

  return (
    <section aria-labelledby="recent" className="mt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="recent" className="text-lg font-semibold">
          Recent transactions, {account.currency} account
        </h2>
        <Link to={`/history?account=${account.id}`} className="shrink-0 font-medium text-emerald-800 underline">
          See all
        </Link>
      </div>
      {recent.isPending && <p className="mt-3 text-stone-600">Loading transactions…</p>}
      {recent.error && <LoadError message={recent.error.message} onRetry={() => recent.refetch()} />}
      {recent.data?.items.length === 0 && <p className="mt-3 text-stone-600">No transactions yet.</p>}
      {recent.data && recent.data.items.length > 0 && <TransactionList items={recent.data.items} />}
    </section>
  )
}
