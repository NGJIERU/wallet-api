import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../api'
import Details from '../Details'
import { formatMoney } from '../money'
import { errorBox, primaryButton, secondaryButton } from '../styles'
import { isUnclear, useSendOperation, type Kind, type Operation, type Result } from './operation'
import StepTitle from './StepTitle'

const TITLES: Record<Kind, string> = {
  deposit: 'Check your deposit',
  withdraw: 'Check your withdrawal',
  transfer: 'Check your transfer',
}
const BUTTONS: Record<Kind, string> = { deposit: 'Deposit now', withdraw: 'Withdraw now', transfer: 'Transfer now' }

interface Props {
  operation: Operation
  onBack: () => void
  onDone: (result: Result) => void
}

export default function ConfirmStep({ operation, onBack, onDone }: Props) {
  const { kind, account, toAccountId, amount } = operation
  const send = useSendOperation()
  // True once a try ended without a clear answer. From then on "Back" is gone: a changed
  // operation gets a new key, and the first one may already have moved the money.
  const [unclear, setUnclear] = useState(false)

  // A fast double click arrives before the button is drawn as disabled; this stops the second one.
  const sending = useRef(false)

  function submit() {
    if (sending.current) return
    sending.current = true
    send.mutate(operation, {
      onSettled: () => {
        sending.current = false
      },
      onSuccess: onDone,
      onError: (error) => {
        if (isUnclear(error)) setUnclear(true)
        // 429 says nothing about an earlier try. Any other 4xx means that no try moved money.
        else if (!(error instanceof ApiError && error.status === 429)) setUnclear(false)
      },
    })
  }

  const own = `${account.currency} account (ID ${account.id})`
  const rows: [string, string][] = [
    ['Amount', formatMoney(amount, account.currency)],
    [kind === 'deposit' ? 'To' : 'From', own],
  ]
  if (kind === 'transfer') rows.push(['To', `Account ID ${toAccountId}`])

  return (
    <>
      <StepTitle>{TITLES[kind]}</StepTitle>
      <Details rows={rows} />
      {kind === 'transfer' && (
        <p className="mt-4 rounded-lg bg-amber-100 px-3 py-2.5 text-sm text-amber-950">
          Check the account ID with the other person. We can't show their name, and a transfer can't be undone.
        </p>
      )}

      {send.error && (
        <div role="alert" className={`mt-4 ${errorBox}`}>
          <p>{send.error.message}</p>
          {unclear && (
            <p className="mt-1">
              We don't know yet if this went through. It is safe to try again here: the money moves only once.
            </p>
          )}
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        {unclear ? (
          <Link to={`/?account=${account.id}`} className={secondaryButton}>
            See transactions
          </Link>
        ) : (
          <button type="button" onClick={onBack} disabled={send.isPending} className={secondaryButton}>
            Back
          </button>
        )}
        <button type="button" onClick={submit} disabled={send.isPending} className={primaryButton}>
          {send.isPending ? 'Sending…' : unclear ? 'Try again' : BUTTONS[kind]}
        </button>
      </div>
    </>
  )
}
