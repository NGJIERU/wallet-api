import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import type { Account } from '../dashboard/queries'

export type Kind = 'deposit' | 'withdraw' | 'transfer'

/** What the user typed in the form. Kept as text so "Back" can show it again. */
export interface Draft {
  accountId: number
  toAccountId: string
  amount: string
}

/** One checked operation, ready to send. */
export interface Operation {
  kind: Kind
  account: Account
  /** Only for transfers. */
  toAccountId?: number
  /** Whole minor units. */
  amount: number
  /** Made once per operation and sent with every try, so the API moves the money only once. */
  idempotencyKey: string
}

export interface Result {
  id: string
  createdAt: string
  balanceAfter: number
}

export function newIdempotencyKey(): string {
  // Not crypto.randomUUID(): browsers offer that only on HTTPS and localhost.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return 'web-' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** True when the money may have moved although we got no clear answer. */
export function isUnclear(error: Error): boolean {
  if (!(error instanceof ApiError)) return true
  // 409: the account is busy, or an earlier try with this key is still running.
  return error.status < 400 || error.status >= 500 || error.status === 409
}

export function useSendOperation() {
  const { call } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ kind, account, toAccountId, amount, idempotencyKey }: Operation): Promise<Result> => {
      if (kind === 'transfer') {
        const body = { fromAccountId: account.id, toAccountId, amount }
        const res = await call<{ id: string; createdAt: string; fromBalanceAfter: number }>('POST', '/transfers', {
          body,
          idempotencyKey,
        })
        return { id: res.id, createdAt: res.createdAt, balanceAfter: res.fromBalanceAfter }
      }
      const path = `/accounts/${account.id}/${kind === 'deposit' ? 'deposits' : 'withdrawals'}`
      return call<Result>('POST', path, { body: { amount }, idempotencyKey })
    },
    // Also after an error, because the money may have moved.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
    },
  })
}
