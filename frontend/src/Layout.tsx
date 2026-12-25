import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, Outlet } from 'react-router'
import { ApiError } from './api'
import { useAuth } from './auth/AuthContext'

function newQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // 'always': try even when the browser says it is offline, so the user sees an error at once. The default
      // waits silently, and would send a transfer by itself when the connection comes back.
      mutations: { networkMode: 'always' },
      queries: {
        networkMode: 'always',
        staleTime: 10_000,
        // Retry only when the network or the server failed; a 4xx answer will not change by itself.
        retry: (count, error) => count < 2 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
      },
    },
  })
}

/**
 * Frame around every logged-in page. The cached API data lives here, so logging out drops it
 * and the next user never sees it.
 */
export default function Layout() {
  const { session, logout } = useAuth()
  const [queryClient] = useState(newQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <header className="bg-emerald-900 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="text-lg font-semibold focus-visible:outline-2 focus-visible:outline-white">
            Wallet
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate text-sm text-emerald-100">{session?.email}</span>
            <button
              type="button"
              onClick={logout}
              className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-white"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8 md:py-10">
        <Outlet />
      </main>
    </QueryClientProvider>
  )
}
