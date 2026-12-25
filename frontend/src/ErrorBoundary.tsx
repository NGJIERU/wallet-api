import { Component, type ReactNode } from 'react'

/** Shows a message instead of a blank page when a component crashes. React needs a class for this. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto max-w-md px-5 py-16">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-stone-600">
          This page stopped working. If you were moving money, check your transactions before you try again.
        </p>
        <a href="/" className="mt-6 inline-block font-medium text-emerald-800 underline">
          Go to the dashboard
        </a>
      </main>
    )
  }
}
