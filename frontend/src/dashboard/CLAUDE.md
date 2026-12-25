# frontend/src/dashboard

- `DashboardPage.tsx`: account cards with balances and links to transfer, deposit and withdraw; the selected account is in the address (`/?account=3`).
- `OpenAccountForm.tsx`: opens an account in a currency the user does not have yet, from a short list.
- `RecentTransactions.tsx`: the newest 5 transactions of the selected account.
- `LoadError.tsx`: error message with a "Try again" button.
- `queries.ts`: API types and the TanStack Query hooks for accounts and transactions.
- `Dashboard.test.tsx`: dashboard tests with a fake `fetch`.
