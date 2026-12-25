# frontend/src

- `main.tsx`: starts React with the router and `AuthProvider`.
- `App.tsx`: the routes; `/login` and `/register` when logged out, everything else needs a login.
- `App.test.tsx`: login, register, logout, session expiry and error messages, with a fake `fetch`.
- `HomePage.tsx`: page after login; for now a header with logout and a welcome line.
- `api.ts`: `request()` for all API calls; turns every failure into an `ApiError` with a readable message.
- `index.css`: loads Tailwind and sets the page colours.
- `auth/`: login, register and the session.
