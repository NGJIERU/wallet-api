# concurrency (tests)

Heavy parallel tests against a real Postgres (tag `concurrency`, run alone with `mvn test -Dgroups=concurrency`). They call services directly with many threads started together on a latch; no sleeps are used for synchronization.

- `ConcurrencyTestBase.java`: base class tagged `concurrency`: one shared Spring context with a 30 s lock timeout and a 50-connection pool; helpers to create and fund wallets and a no-negative-balance check.
- `ConcurrentRunner.java`: runs N tasks on a latch with a 60 s timeout that fails loudly on a hang, classifies each result as an `Outcome`, and logs counts and wall time.
- `HarnessInfraTest.java`: proves the heavy settings are applied and 20 threads can fund their own wallets through the runner.
- `HarnessSelfTest.java`: tests the harness itself: outcome classification, per-outcome counts, a hung task fails instead of freezing.
- `HotAccountTest.java`: 50 withdrawals on a balance for 10 succeed exactly, shuffled mixed deposits and withdrawals stay exact, one source to 20 destinations conserves money.
- `KeyRaceTest.java`: same key and body applies once, same key with different amounts has one winner, a failing first attempt consumes no key.
- `NotificationConcurrencyTest.java`: 20 threads handling the same event create exactly one notification.
- `OutboxCheck.java`: scoped outbox-versus-ledger assertions (one event per ledger entry, order, no orphans); deliberately not a global hook.
- `OutboxConcurrencyTest.java`: random transfers, a hot account and same-key races each give exactly one event per ledger entry, in per-account order.
- `OutboxDeadlockRetryTest.java`: forced deadlock plus retry: the victim's rolled-back attempt leaves no event.
- `OutboxRelayOrderTest.java`: end to end: every ledger entry appears on the topic exactly once, in per-account order, after the relay drains.
- `Outcome.java`: enum OK, INSUFFICIENT, KEY_REUSE, BUSY, UNEXPECTED, classified from the exception cause chain.
- `RandomTransfersTest.java`: random transfers between 8 accounts conserve money and never fail unexpectedly (seeded random, seed logged).
- `RetryOnRealDeadlockTest.java`: a forced real deadlock (opposite lock order): Postgres kills one victim, the retry runs it once, and both transfers apply exactly once.
