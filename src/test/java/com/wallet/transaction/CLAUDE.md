# transaction (tests)

- `LedgerPersistenceTest.java`: a transfer with two ledger entries round-trips through the database (funds the sender first so reconciliation stays consistent).
- `MoneyApiIntegrationTest.java`: HTTP tests for deposit and withdrawal: 201, overdraw 422 with no change, replay with the same key, key reuse 422, missing or malformed key 400, invalid amounts 400 and the maximum accepted, another user's account 404.
- `MoneyServiceTest.java`: service-level deposit and withdrawal: ledger entries match balance, overdraw writes nothing, replay moves money once, a failed request does not consume its key.
- `TransactionHistoryApiIntegrationTest.java`: history is newest first and the cursor walks to the end, exact-full last page has no cursor, transfer shows as debit and credit, ownership 404 and 401, invalid paging 400, transaction detail shows only the caller's side.
- `TransactionHistoryQueryCountTest.java`: history runs the same number of SQL statements whatever the page size (no N+1).
- `TransferApiIntegrationTest.java`: HTTP tests for transfers: 201 and balances move, insufficient funds 422, replay, key reuse 422, missing destination 404, foreign source 404, same account 400, missing key 400 and no token 401.
- `TransferServiceTest.java`: service-level transfer: one transaction with a debit and a credit, insufficient funds leaves no partial writes and keeps the key free, replay, key reuse, ownership and missing destination.
