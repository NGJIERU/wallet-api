import { useAuth } from './auth/AuthContext'

export default function HomePage() {
  const { session, logout } = useAuth()

  return (
    <>
      <header className="bg-emerald-900 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <span className="text-lg font-semibold">Wallet</span>
          <button
            type="button"
            onClick={() => logout()}
            className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-white"
          >
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">
        <h1 className="text-2xl font-semibold">Welcome</h1>
        <p className="mt-2 break-words text-stone-600">You are logged in as {session?.email}.</p>
      </main>
    </>
  )
}
