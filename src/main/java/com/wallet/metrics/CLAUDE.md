# metrics

Micrometer counters for the relay, consumer and rate limiter. Tags are fixed value sets (`outcome`, `scope`), never ids; every series is registered at start so it exists at 0.

- `EventMetrics.java`: `wallet.relay.published`, `wallet.relay.failed` and `wallet.consumer.events` (outcomes processed, duplicate, dead_lettered, skipped).
- `LimiterMetrics.java`: `wallet.ratelimit.decisions` for every scope (auth, money, default) and outcome (allowed, denied, degraded).
