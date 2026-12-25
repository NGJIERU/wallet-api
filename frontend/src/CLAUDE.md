# frontend/src

- `main.tsx`: starts React with the router and `AuthProvider`.
- `App.tsx`: the routes; `/login` and `/register` when logged out, everything else needs a login.
- `App.test.tsx`: login, register, logout, session expiry and error messages, with a fake `fetch`.
- `Layout.tsx`: header with logout around every logged-in page, and the TanStack Query cache, which is dropped at logout.
- `money.ts`: `formatMoney()`: API minor units to text, with the right decimals per currency.
- `api.ts`: `request()` for all API calls; turns every failure into an `ApiError` with a readable message.
- `index.css`: loads Tailwind and sets the page colours.
- `auth/`: login, register and the session.
- `dashboard/`: the page after login.
