# idempotency

Idempotency-Key handling: the claim runs inside the money transaction, so a rolled-back request leaves no key behind.

- `IdempotencyConflictException.java`: a concurrent duplicate hit the lock timeout while the first request was still running (409).
- `IdempotencyKeyReuseException.java`: the same key was reused with a different request (422).
- `IdempotencyService.java`: validates the key (1 to 64 printable ASCII, no spaces), hashes method, path and canonical body with SHA-256, `claim` inserts or replays the stored response under a per-transaction lock timeout, `complete` stores the response.
- `InvalidIdempotencyKeyException.java`: missing or malformed key header (400).
- `StoredResponse.java`: stored status code and JSON body returned on a replay.
