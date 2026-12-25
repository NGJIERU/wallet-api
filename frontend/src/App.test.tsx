import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { AuthProvider } from './auth/AuthContext'

const fetchMock = vi.fn<typeof fetch>()

function answer(status: number, body: unknown, headers: Record<string, string> = {}) {
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status, headers }))
}

const token = { accessToken: 'jwt', tokenType: 'Bearer', expiresInSeconds: 900 }

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function submit(button: string, password = 'password123') {
  await userEvent.type(screen.getByLabelText('Email'), 'Alice@Example.com')
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: button }))
}

beforeEach(() => {
  // Calls without a queued answer, such as GET /accounts on the dashboard, get an empty list.
  fetchMock.mockReset().mockImplementation(async () => new Response('[]'))
  vi.stubGlobal('fetch', fetchMock)
  sessionStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('home needs a login', () => {
  open('/')
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
})

test('login opens home, survives a reload, and logout ends it', async () => {
  answer(200, token)
  const first = open('/login')
  await submit('Log in')
  await screen.findByText(/alice@example.com/)
  first.unmount()

  open('/')
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
  expect(sessionStorage.length).toBe(0)
})

test('wrong password shows a message', async () => {
  answer(401, { detail: 'Invalid credentials' })
  open('/login')
  await submit('Log in')
  expect((await screen.findByRole('alert')).textContent).toBe('Wrong email or password.')
})

test('rate limit tells the user how long to wait', async () => {
  answer(429, { detail: 'Rate limit exceeded, retry later' }, { 'Retry-After': '6' })
  open('/login')
  await submit('Log in')
  expect((await screen.findByRole('alert')).textContent).toBe('Too many attempts. Try again in 6 seconds.')
})

test('register creates the user and logs in', async () => {
  answer(201, { id: 1, email: 'alice@example.com' })
  answer(200, token)
  open('/register')
  await submit('Register')
  await screen.findByText(/alice@example.com/)
  expect(fetchMock.mock.calls.map((c) => c[0]).slice(0, 2)).toEqual(['/auth/register', '/auth/login'])
})

test('a failed login after register sends the user to the login page', async () => {
  answer(201, { id: 1, email: 'alice@example.com' })
  answer(429, {})
  open('/register')
  await submit('Register')
  expect((await screen.findByRole('status')).textContent).toBe('Your user is created. Please log in.')
})

test('a short password is stopped before the API is called', async () => {
  open('/register')
  await submit('Register', 'short')
  expect(screen.getByRole('alert').textContent).toBe('Use a password with 8 to 72 characters.')
  expect(fetchMock).not.toHaveBeenCalled()
})

test('the session ends when the token expires', () => {
  vi.useFakeTimers()
  sessionStorage.setItem(
    'wallet.session',
    JSON.stringify({ token: 'jwt', email: 'alice@example.com', expiresAt: Date.now() + 5000 }),
  )
  open('/')
  expect(screen.getByText('alice@example.com')).toBeTruthy()
  act(() => vi.advanceTimersByTime(5000))
  expect(screen.getByRole('status').textContent).toContain('Your session ended')
})
