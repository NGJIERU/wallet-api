# common

Shared helpers for database failures and transaction retry.

- `ContentionException.java`: thrown when retries for a deadlock or serialization failure run out (mapped to 409).
- `PgErrors.java`: recognizes Postgres SQLSTATEs anywhere in a cause chain: lock timeout 55P03, deadlock 40P01, serialization 40001; defines which are retryable (not the lock timeout).
- `TransactionRetry.java`: re-runs a whole transaction with exponential back-off and jitter on retryable failures; injectable sleeper for tests.
