import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../auth/AuthContext'

let answers: Record<string, [status: number, body: unknown]>
const fetchMock = vi.fn(async (path: string) => {
  const [status, body] = answers[path] ?? [404, { detail: `no fake answer for ${path}` }]
  return new Response(JSON.stringify(body), { status })
})

const item = (id: number, type: string, direction: string) => ({
  ledgerEntryId: id, transactionId: `t${id}`, type, direction, amount: id * 100, currency: 'SGD', createdAt: '2026-12-01T10:00:00Z',
})

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  sessionStorage.setItem(
    'wallet.session',
    JSON.stringify({ token: 'jwt', email: 'alice@example.com', expiresAt: Date.now() + 900_000 }),
  )
  answers = {
    '/accounts': [200, [{ id: 3, currency: 'SGD', balance: 0, createdAt: '2026-12-01T00:00:00Z' }]],
    '/accounts/3/transactions?limit=20': [200, { items: [item(9, 'TRANSFER', 'CREDIT')], nextCursor: 'a+b' }],
    '/accounts/3/transactions?limit=20&cursor=a%2Bb': [200, { items: [item(8, 'WITHDRAWAL', 'DEBIT')], nextCursor: null }],
    '/transactions/t9': [
      200,
      { id: 't9', type: 'TRANSFER', currency: 'SGD', amount: 900, createdAt: '2026-12-01T10:00:00Z', entries: [{ accountId: 3, direction: 'CREDIT' }] },
    ],
  }
})

afterEach(cleanup)

test('"Load more" adds older transactions until the last page, also after an error', async () => {
  const older = '/accounts/3/transactions?limit=20&cursor=a%2Bb'
  const good = answers[older]
  answers[older] = [429, {}]
  open('/history?account=3')
  await screen.findByText('Transfer in')

  await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
  await screen.findByText(/Too many attempts/)
  screen.getByText('Transfer in')

  answers[older] = good
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await screen.findByText('Withdrawal')
  screen.getByText('Transfer in')
  expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()
})

test('a transaction opens its details', async () => {
  open('/history?account=3')
  await userEvent.click(await screen.findByRole('link', { name: /Transfer in/ }))
  await screen.findByText('t9')
  screen.getByText('+ SGD 9.00')
  screen.getByText('SGD account (ID 3)')
})

test('an unknown transaction shows a message', async () => {
  open('/history/nope')
  await screen.findByText("We can't find this transaction.")
})
