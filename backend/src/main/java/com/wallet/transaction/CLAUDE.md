# transaction

Money movement (deposit, withdrawal, transfer) with idempotency and the outbox, plus read endpoints for history and detail.

- `Direction.java`: enum DEBIT or CREDIT.
- `InvalidPageRequestException.java`: bad `limit` or `cursor` on the history query (400).
- `InvalidTransferException.java`: invalid transfer request (400).
- `LedgerEntry.java`: append-only JPA entity for `ledger_entries`; plain id columns instead of relations, so no lazy loading.
- `LedgerEntryRepository.java`: one-query cursor-paginated history (joined with transactions) and the detail query limited to accounts the caller owns.
- `MoneyController.java`: `POST /accounts/{accountId}/deposits` and `/withdrawals`; the `Idempotency-Key` header is checked by the service so key errors share one format.
- `MoneyRequest.java`: amount body (not null, positive, max 10,000,000,000 minor units).
- `MoneyService.java`: deposit and withdrawal inside one transaction: idempotency claim, row lock, ledger entry, outbox event, store the response.
- `Transaction.java`: immutable JPA entity for `transactions`.
- `TransactionDetailResponse.java`: detail response with only the caller's own entries.
- `TransactionDetailRow.java`: flat row returned by the detail query.
- `TransactionHistoryItem.java`: one history row (ledger entry id, transaction id, type, direction, amount, currency, time).
- `TransactionHistoryPage.java`: a page of history items plus the next cursor (null on the last page).
- `TransactionNotFoundException.java`: transaction missing or not the caller's (404).
- `TransactionQueryController.java`: `GET /accounts/{accountId}/transactions` (cursor, limit) and `GET /transactions/{id}`.
- `TransactionQueryService.java`: read-only history and detail with ownership check; limit 1 to 100.
- `TransactionRepository.java`: JPA repository for transactions.
- `TransactionResponse.java`: response for a deposit or withdrawal (includes balance after).
- `TransactionType.java`: enum DEPOSIT, WITHDRAWAL, TRANSFER.
- `TransferController.java`: `POST /transfers`; returns the stored response as-is, so a replay is the stored bytes.
- `TransferRequest.java`: transfer body (from account, to account, amount).
- `TransferResponse.java`: transfer response (includes the sender's balance after).
- `TransferService.java`: deliberately not transactional; wraps each attempt in `TransactionRetry` (3 attempts by default) so every retry gets a fresh transaction.
- `TransferTransaction.java`: one attempt at a transfer in its own transaction: claim, ordered row locks, two ledger entries, two outbox events, store the response.
