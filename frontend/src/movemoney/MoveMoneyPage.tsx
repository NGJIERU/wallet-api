import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import LoadError from '../dashboard/LoadError'
import { useAccounts } from '../dashboard/queries'
import ConfirmStep from './ConfirmStep'
import MoneyForm from './MoneyForm'
import type { Draft, Kind, Operation, Result } from './operation'
import Receipt from './Receipt'

type Step =
  | { name: 'form' }
  | { name: 'confirm'; operation: Operation }
  | { name: 'receipt'; operation: Operation; result: Result }

/** Deposit, withdraw or transfer: form, then confirm, then receipt. */
export default function MoveMoneyPage({ kind }: { kind: Kind }) {
  const accounts = useAccounts()
  const [params] = useSearchParams()
  const [step, setStep] = useState<Step>({ name: 'form' })
  const [draft, setDraft] = useState<Draft | null>(null)

  if (accounts.isPending) return <p className="text-stone-600">Loading your accounts…</p>
  if (!accounts.data) return <LoadError message={accounts.error.message} onRetry={() => accounts.refetch()} />

  const list = accounts.data
  if (list.length === 0) {
    return (
      <p>
        You need an account first.{' '}
        <Link to="/" className="font-medium text-emerald-800 underline">
          Open one on the dashboard
        </Link>
      </p>
    )
  }

  const startAccount = list.find((a) => String(a.id) === params.get('account')) ?? list[0]

  return (
    <div className="mx-auto max-w-md">
      {step.name === 'form' && (
        <MoneyForm
          kind={kind}
          accounts={list}
          initial={draft ?? { accountId: startAccount.id, toAccountId: '', amount: '' }}
          onContinue={(newDraft, operation) => {
            setDraft(newDraft)
            setStep({ name: 'confirm', operation })
          }}
        />
      )}
      {step.name === 'confirm' && (
        <ConfirmStep
          operation={step.operation}
          onBack={() => setStep({ name: 'form' })}
          onDone={(result) => setStep({ name: 'receipt', operation: step.operation, result })}
        />
      )}
      {step.name === 'receipt' && (
        <Receipt
          operation={step.operation}
          result={step.result}
          onAgain={() => {
            setDraft({ accountId: step.operation.account.id, toAccountId: '', amount: '' })
            setStep({ name: 'form' })
          }}
        />
      )}
    </div>
  )
}
