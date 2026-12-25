# frontend/src

- `main.tsx`: starts React with the router and `AuthProvider`.
- `App.tsx`: the routes; `/login` and `/register` when logged out, everything else needs a login.
- `App.test.tsx`: login, register, logout, session expiry and error messages, with a fake `fetch`.
- `Layout.tsx`: header with logout around every logged-in page, and the TanStack Query cache, which is dropped at logout.
- `money.ts`, `money.test.ts`: API minor units to text and typed text to minor units, with the right decimals per currency.
- `date.ts`: API timestamps to text.
- `styles.ts`: Tailwind classes shared by several pages.
- `api.ts`: `request()` for all API calls; turns every failure into an `ApiError` with a readable message.
- `Details.tsx`: label and value rows for confirm, receipt and transaction details.
- `ErrorBoundary.tsx`: shows a message instead of a blank page when the app crashes.
- `LoadError.tsx`: error message with a "Try again" button.
- `index.css`: loads Tailwind and sets the page colours.
- `auth/`: login, register and the session.
- `dashboard/`: the page after login.
- `history/`: full history of an account and the details of one transaction.
- `movemoney/`: deposit, withdraw and transfer.
