import { Link } from 'react-router'
import { formatDateTime } from '../date'
import Details from '../Details'
import { formatMoney } from '../money'
import { primaryButton, secondaryButton } from '../styles'
import type { Kind, Operation, Result } from './operation'
import StepTitle from './StepTitle'

const TITLES: Record<Kind, string> = {
  deposit: 'Deposit done',
  withdraw: 'Withdrawal done',
  transfer: 'Transfer done',
}
const AGAIN: Record<Kind, string> = {
  deposit: 'New deposit',
  withdraw: 'New withdrawal',
  transfer: 'New transfer',
}

interface Props {
  operation: Operation
  result: Result
  onAgain: () => void
}

export default function Receipt({ operation, result, onAgain }: Props) {
  const { kind, account, toAccountId, amount } = operation
  const own = `${account.currency} account (ID ${account.id})`
  const rows: [string, string][] = [
    ['Amount', formatMoney(amount, account.currency)],
    [kind === 'deposit' ? 'To' : 'From', own],
  ]
  if (kind === 'transfer') rows.push(['To', `Account ID ${toAccountId}`])
  rows.push(
    ['Date', formatDateTime(result.createdAt)],
    ['New balance', formatMoney(result.balanceAfter, account.currency)],
    ['Reference', result.id],
  )

  return (
    <>
      <StepTitle>{TITLES[kind]}</StepTitle>
      <Details rows={rows} />
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={onAgain} className={secondaryButton}>
          {AGAIN[kind]}
        </button>
        <Link to={`/?account=${account.id}`} className={primaryButton}>
          Dashboard
        </Link>
      </div>
    </>
  )
}
