import { Link, useParams } from 'react-router'
import { ApiError } from '../api'
import { useTransaction, type TransactionDetail } from '../dashboard/queries'
import { formatDateTime } from '../date'
import Details from '../Details'
import LoadError from '../LoadError'
import { signedAmount, transactionLabel } from './transaction'

export default function TransactionPage() {
  const { id = '' } = useParams()
  const transaction = useTransaction(id)
  const { data, error } = transaction
  const accountId = data?.entries[0].accountId
  // 400: the id in the address is not a valid one.
  const notFound = error instanceof ApiError && (error.status === 404 || error.status === 400)

  return (
    <div className="mx-auto max-w-md">
      <Link
        to={accountId ? `/history?account=${accountId}` : '/history'}
        className="font-medium text-emerald-800 underline"
      >
        Transaction history
      </Link>
      {transaction.isPending && <p className="mt-4 text-stone-600">Loading transaction…</p>}
      {notFound && <p className="mt-4">We can't find this transaction.</p>}
      {error && !notFound && <LoadError message={error.message} onRetry={() => transaction.refetch()} />}
      {data && <Transaction data={data} />}
    </div>
  )
}

function Transaction({ data }: { data: TransactionDetail }) {
  // Always one entry: transfers need the same currency, and a user has one account per currency.
  const { accountId, direction } = data.entries[0]
  const rows: [string, string][] = [
    ['Amount', signedAmount(data.amount, data.currency, direction)],
    [direction === 'CREDIT' ? 'To' : 'From', `${data.currency} account (ID ${accountId})`],
    ['Date', formatDateTime(data.createdAt)],
    ['Reference', data.id],
  ]

  return (
    <>
      <h1 className="mt-4 text-2xl font-semibold">{transactionLabel(data.type, direction)}</h1>
      <Details rows={rows} />
      {data.type === 'TRANSFER' && (
        <p className="mt-4 text-sm text-stone-600">Only your side is shown, not the other person's account.</p>
      )}
    </>
  )
}
