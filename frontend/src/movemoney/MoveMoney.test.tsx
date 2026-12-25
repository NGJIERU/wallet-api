import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../auth/AuthContext'

const accounts = [
  { id: 3, currency: 'SGD', balance: 10000, createdAt: '2026-12-01T00:00:00Z' },
  { id: 4, currency: 'JPY', balance: 2500, createdAt: '2026-12-01T00:00:00Z' },
]
const transferred = { id: 'ref-1', createdAt: '2026-12-01T10:00:00Z', fromBalanceAfter: 8800 }

/** Answers to POST requests, in order. 'offline' makes the request fail. */
let posts: (['offline'] | [status: number, body: unknown])[]
const fetchMock = vi.fn(async (path: string, init: RequestInit) => {
  if (init.method === 'POST') {
    const [status, body] = posts.shift()!
    if (status === 'offline') throw new TypeError('Failed to fetch')
    return new Response(JSON.stringify(body), { status })
  }
  return new Response(JSON.stringify(path === '/accounts' ? accounts : { items: [], nextCursor: null }))
})

const sent = () =>
  fetchMock.mock.calls
    .filter(([, init]) => init.method === 'POST')
    .map(([path, init]) => ({
      path,
      body: JSON.parse(String(init.body)),
      key: new Headers(init.headers).get('Idempotency-Key'),
    }))

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function fillTransfer(to = '12', amount = '12.00') {
  await userEvent.type(await screen.findByLabelText('To account ID'), to)
  await userEvent.type(screen.getByLabelText(/Amount/), amount)
  await click('Continue')
}

beforeEach(() => {
  posts = []
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
  sessionStorage.setItem(
    'wallet.session',
    JSON.stringify({ token: 'jwt', email: 'alice@example.com', expiresAt: Date.now() + 900_000 }),
  )
})

afterEach(cleanup)

test('transfer: nothing is sent before the confirm, then a receipt', async () => {
  posts = [[201, transferred]]
  open('/transfer?account=3')
  await fillTransfer()
  screen.getByRole('heading', { name: 'Check your transfer' })
  screen.getByText('Account ID 12')
  expect(sent()).toEqual([])

  await click('Transfer now')
  await screen.findByRole('heading', { name: 'Transfer done' })
  screen.getByText('SGD 88.00')
  screen.getByText('ref-1')
  expect(sent()).toMatchObject([{ path: '/transfers', body: { fromAccountId: 3, toAccountId: 12, amount: 1200 } }])
  expect(sent()[0].key).toMatch(/^web-[0-9a-f]{32}$/)
})

test.each([
  ['/deposit?account=4', 'Deposit now', 'Deposit done', '/accounts/4/deposits'],
  ['/withdraw?account=4', 'Withdraw now', 'Withdrawal done', '/accounts/4/withdrawals'],
])('%s uses the chosen account', async (url, button, done, path) => {
  posts = [[201, { id: 'ref-2', createdAt: '2026-12-01T10:00:00Z', balanceAfter: 2000 }]]
  open(url)
  await userEvent.type(await screen.findByLabelText('Amount in JPY'), '500')
  await click('Continue')
  await click(button)
  await screen.findByRole('heading', { name: done })
  expect(sent()).toMatchObject([{ path, body: { amount: 500 } }])
})

test('without a clear answer the retry uses the same key and Back is gone', async () => {
  posts = [['offline'], [429, {}], [201, transferred]]
  open('/transfer?account=3')
  await fillTransfer()
  await click('Transfer now')
  await screen.findByText(/We don't know yet/)
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()

  await click('Try again')
  await screen.findByText(/Too many attempts/)
  screen.getByText(/We don't know yet/)

  await click('Try again')
  await screen.findByRole('heading', { name: 'Transfer done' })
  expect(sent()).toHaveLength(3)
  expect(new Set(sent().map((s) => s.key)).size).toBe(1)
})

test('a double click sends one request', async () => {
  posts = [[201, transferred], [201, transferred]]
  open('/transfer?account=3')
  await fillTransfer()
  const button = screen.getByRole('button', { name: 'Transfer now' })
  act(() => {
    button.click()
    button.click()
  })
  await screen.findByRole('heading', { name: 'Transfer done' })
  expect(sent()).toHaveLength(1)
})

test('after a clear refusal the user can go back, change the details and send a new operation', async () => {
  posts = [
    [404, { detail: 'Destination account 12 not found' }],
    [201, transferred],
  ]
  open('/transfer?account=3')
  await fillTransfer()
  await click('Transfer now')
  await screen.findByText('Destination account 12 not found')

  await click('Back')
  const to = screen.getByLabelText<HTMLInputElement>('To account ID')
  expect(to.value).toBe('12')
  await userEvent.clear(to)
  await userEvent.type(to, '13')
  await click('Continue')
  await click('Transfer now')
  await screen.findByRole('heading', { name: 'Transfer done' })
  expect(sent()[1].body.toAccountId).toBe(13)
  expect(sent()[1].key).not.toBe(sent()[0].key)
})

test.each([
  ['x', '5', /Enter the account ID as a number/],
  ['4', '5', /Account 4 is your own/],
  ['12', '5.001', /up to 2 decimals/],
  ['12', '0', /above zero/],
  ['12', '100.01', /You have SGD 100.00/],
])('form stops transfer to "%s" of "%s"', async (to, amount, message) => {
  open('/transfer?account=3')
  await fillTransfer(to, amount)
  expect(screen.getByRole('alert').textContent).toMatch(message)
})
