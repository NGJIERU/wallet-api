import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../auth/AuthContext'

type Answer = [status: number, body: unknown]
let answers: Record<string, Answer>
const fetchMock = vi.fn(async (path: string, init: RequestInit) => {
  const [status, body] = answers[`${init.method} ${path}`] ?? [404, { detail: `no fake answer for ${path}` }]
  return new Response(JSON.stringify(body), { status })
})

const account = (id: number, currency: string, balance: number) => ({ id, currency, balance, createdAt: '2026-12-01T00:00:00Z' })
const item = (ledgerEntryId: number, type: string, direction: string, amount: number, currency: string) => ({
  ledgerEntryId, transactionId: `t${ledgerEntryId}`, type, direction, amount, currency, createdAt: '2026-12-01T10:00:00Z',
})

function open(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
  sessionStorage.setItem(
    'wallet.session',
    JSON.stringify({ token: 'jwt', email: 'alice@example.com', expiresAt: Date.now() + 900_000 }),
  )
  answers = {
    'GET /accounts': [200, [account(4, 'JPY', 2500), account(3, 'SGD', 123456)]],
    'GET /accounts/3/transactions?limit=5': [200, { items: [item(9, 'TRANSFER', 'DEBIT', 1200, 'SGD')], nextCursor: null }],
    'GET /accounts/4/transactions?limit=5': [200, { items: [item(8, 'DEPOSIT', 'CREDIT', 2500, 'JPY')], nextCursor: null }],
  }
})

afterEach(cleanup)

test('shows balances and the transactions of the selected account', async () => {
  open()
  await screen.findByText('SGD 1,234.56')
  await screen.findByText('Transfer out')
  screen.getByText('− SGD 12.00')

  await userEvent.click(screen.getByRole('button', { name: /JPY account/ }))
  await screen.findByText('Deposit')
  screen.getByText('+ JPY 2,500')
  expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Authorization')).toBe('Bearer jwt')
})

test('the account in the address is selected', async () => {
  open('/?account=4')
  expect((await screen.findByRole('button', { name: /JPY account/ })).getAttribute('aria-pressed')).toBe('true')
})

test('a new user opens the first account', async () => {
  answers['GET /accounts'] = [200, []]
  open()
  await screen.findByText(/You have no accounts yet/)
  answers['POST /accounts'] = [201, account(5, 'USD', 0)]
  answers['GET /accounts'] = [200, [account(5, 'USD', 0)]]
  answers['GET /accounts/5/transactions?limit=5'] = [200, { items: [], nextCursor: null }]

  await userEvent.selectOptions(screen.getByLabelText('Open a new account'), 'USD')
  await userEvent.click(screen.getByRole('button', { name: 'Open account' }))
  await screen.findByText('USD 0.00')
  await screen.findByText('No transactions yet.')
  expect(screen.queryByRole('option', { name: /USD/ })).toBeNull()
  const post = fetchMock.mock.calls.find(([, init]) => init.method === 'POST')
  expect(post?.[1].body).toBe('{"currency":"USD"}')
})

test('a rejected token sends the user to login', async () => {
  answers['GET /accounts'] = [401, { detail: 'Authentication is required' }]
  open()
  expect((await screen.findByRole('status')).textContent).toContain('Your session ended')
  expect(sessionStorage.length).toBe(0)
})

test('a failed load can be tried again', async () => {
  const good = answers['GET /accounts']
  answers['GET /accounts'] = [429, {}]
  open()
  await screen.findByText(/Too many attempts/)
  answers['GET /accounts'] = good
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await screen.findByText('SGD 1,234.56')
})
