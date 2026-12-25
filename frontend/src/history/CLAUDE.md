# frontend/src/history

- `HistoryPage.tsx`: `/history?account=3`: all transactions of an account, 20 at a time with "Load more".
- `TransactionPage.tsx`: `/history/<transaction id>`: one transaction, the user's own side only (the API gives no more).
- `TransactionList.tsx`: the list of transactions, also used on the dashboard.
- `transaction.ts`: label and signed amount of a transaction.
- `History.test.tsx`: tests with a fake `fetch`.
