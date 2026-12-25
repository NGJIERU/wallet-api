import { Link } from 'react-router'
import type { HistoryItem } from '../dashboard/queries'
import { formatDateTime } from '../date'
import { signedAmount, transactionLabel } from './transaction'

export default function TransactionList({ items }: { items: HistoryItem[] }) {
  return (
    <ul className="mt-4 divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-300 bg-white">
      {items.map((item) => (
        <li key={item.ledgerEntryId}>
          <Link
            to={`/history/${item.transactionId}`}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-stone-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700"
          >
            <span>
              <span className="block font-medium">{transactionLabel(item.type, item.direction)}</span>
              <time dateTime={item.createdAt} className="block text-sm text-stone-600">
                {formatDateTime(item.createdAt)}
              </time>
            </span>
            <span
              className={`text-right font-medium tabular-nums ${item.direction === 'CREDIT' ? 'text-emerald-800' : ''}`}
            >
              {signedAmount(item.amount, item.currency, item.direction)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
