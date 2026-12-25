import type { HistoryItem } from '../dashboard/queries'
import { formatMoney } from '../money'

/** "Transfer out", "Deposit" and so on, seen from the user's own account. */
export function transactionLabel(type: HistoryItem['type'], direction: HistoryItem['direction']): string {
  if (type === 'DEPOSIT') return 'Deposit'
  if (type === 'WITHDRAWAL') return 'Withdrawal'
  return direction === 'CREDIT' ? 'Transfer in' : 'Transfer out'
}

/** "+ SGD 25.00" for money in, "− SGD 25.00" for money out. */
export function signedAmount(amount: number, currency: string, direction: HistoryItem['direction']): string {
  return `${direction === 'CREDIT' ? '+' : '−'} ${formatMoney(amount, currency)}`
}
