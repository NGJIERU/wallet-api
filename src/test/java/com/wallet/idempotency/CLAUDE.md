# idempotency (tests)

- `IdempotencyConcurrencyTest.java`: two-thread tests of the claim: a blocked duplicate times out as 409 while the first still commits, a waiting duplicate replays after the first commits, and owns the key if the first rolls back.
- `IdempotencyServiceTest.java`: claim outside a transaction is rejected, fresh key then replay, same key with different request rejected, same key for two users does not collide, rolled-back claim leaves no key, key validation, hash stability.
