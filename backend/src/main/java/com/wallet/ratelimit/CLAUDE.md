# ratelimit

Redis token-bucket rate limiter that fails open when Redis is unavailable. Active only when `app.ratelimit.enabled=true`.

- `OutageLog.java`: logging policy for outages: one WARN per window with a suppressed-failure count, one INFO on recovery, nothing when healthy; injectable clock.
- `RateLimitConfig.java`: binds the properties always; creates the limiter, the Lettuce client customizer and the reconnect back-off customizer only when the flag is on.
- `RateLimitDecision.java`: result record (allowed, remaining, retry-after ms, degraded); `failedOpen()` is the fail-open decision.
- `RateLimitFilter.java`: per-request filter after bearer authentication (created in `SecurityConfig`, not a bean): scopes `auth` (client IP), `money` and `default` (user id); health and `/error` never limited; returns 429 with `Retry-After`; counts requests, not operations.
- `RateLimitProperties.java`: validated `app.ratelimit.*` with defaults in code (auth 10 per minute, money 20 at 5/s, default 60 at 20/s); a bad value stops start-up.
- `RateLimiter.java`: runs the Lua script on Redis, fail-open on any error or timeout, no retry.
- `RedisClientSettings.java`: Redis client options in one place: 100 ms command timeout, 500 ms connect timeout, reject commands while disconnected, reconnect back-off 100 ms to 2 s.
