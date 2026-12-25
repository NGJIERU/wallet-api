import { formatMoney } from '../money'
import LoadError from './LoadError'
import { useRecentTransactions, type Account, type HistoryItem } from './queries'

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

function label(item: HistoryItem): string {
  if (item.type === 'DEPOSIT') return 'Deposit'
  if (item.type === 'WITHDRAWAL') return 'Withdrawal'
  return item.direction === 'CREDIT' ? 'Transfer in' : 'Transfer out'
}

export default function RecentTransactions({ account }: { account: Account }) {
  const recent = useRecentTransactions(account.id)

  return (
    <section aria-labelledby="recent" className="mt-10">
      <h2 id="recent" className="text-lg font-semibold">
        Recent transactions, {account.currency} account
      </h2>
      {recent.isPending && <p className="mt-3 text-stone-600">Loading transactions…</p>}
      {recent.error && <LoadError message={recent.error.message} onRetry={() => recent.refetch()} />}
      {recent.data?.items.length === 0 && <p className="mt-3 text-stone-600">No transactions yet.</p>}
      {recent.data && recent.data.items.length > 0 && (
        <ul className="mt-4 divide-y divide-stone-200 rounded-xl border border-stone-300 bg-white">
          {recent.data.items.map((item) => {
            const isIn = item.direction === 'CREDIT'
            return (
              <li key={item.ledgerEntryId} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="font-medium">{label(item)}</p>
                  <p className="text-sm text-stone-600">
                    <time dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time>
                  </p>
                </div>
                <p className={`text-right font-medium tabular-nums ${isIn ? 'text-emerald-800' : ''}`}>
                  {isIn ? '+' : '−'} {formatMoney(item.amount, item.currency)}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
