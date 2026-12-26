# common (tests)

- `PgErrorsTest.java`: SQLSTATE detection anywhere in a cause chain; deadlock and serialization failure are retryable, lock timeout is not.
- `TransactionRetryTest.java`: retry on deadlock or serialization failure, no retry on lock timeout or ordinary errors, gives up with `ContentionException`, back-off grows per attempt (fake sleeper).
