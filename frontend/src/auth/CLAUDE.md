# frontend/src/auth

- `AuthContext.tsx`: `AuthProvider` and `useAuth()`: session, login, register, logout, and automatic logout when the 15-minute token ends.
- `session.ts`: keeps the session (token, email, expiry) in `sessionStorage`: it survives a refresh and ends with the tab.
- `AuthForm.tsx`: the email and password screen shared by both pages, with password limits matching `RegisterRequest`.
- `LoginPage.tsx`: login, plus the notices after registering or after the session ended.
- `RegisterPage.tsx`: creates the user, then logs in.
