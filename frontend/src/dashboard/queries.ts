import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'

export interface Account {
  id: number
  currency: string
  /** Whole minor units. */
  balance: number
  createdAt: string
}

export interface HistoryItem {
  ledgerEntryId: number
  transactionId: string
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER'
  direction: 'CREDIT' | 'DEBIT'
  /** Whole minor units, always positive. */
  amount: number
  currency: string
  createdAt: string
}

interface HistoryPage {
  items: HistoryItem[]
  nextCursor: string | null
}

export function useAccounts() {
  const { call } = useAuth()
  return useQuery({
    queryKey: ['accounts'],
    // The API promises no order, so sort here: the cards must not swap places after a balance change.
    queryFn: async () => (await call<Account[]>('GET', '/accounts')).sort((a, b) => a.id - b.id),
  })
}

export function useRecentTransactions(accountId: number) {
  const { call } = useAuth()
  return useQuery({
    queryKey: ['transactions', accountId, 'recent'],
    queryFn: () => call<HistoryPage>('GET', `/accounts/${accountId}/transactions?limit=5`),
  })
}

export function useOpenAccount() {
  const { call } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (currency: string) => call<Account>('POST', '/accounts', { body: { currency } }),
    // Also after an error: a 409 means the account was opened somewhere else, for example in another tab.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}
