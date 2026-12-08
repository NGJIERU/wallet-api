# ratelimit (tests)

The limiter-on tests share one Spring context (the seventh) with tiny limits and negligible refill (money 5, auth 3, default 10), so allow and deny are deterministic.

- `AbstractRateLimitIntegrationTest.java`: base class for the limiter-on context; every subclass shares it.
- `ForwardedClientIpTest.java`: eighth context, real Tomcat on a random port with `server.forward-headers-strategy=native` and the limiter on (shared Redis): each `X-Forwarded-For` client gets its own login bucket, and invented leftmost entries in the chain do not escape a client's bucket.
- `LimiterMetricsTest.java`: five allowed then one denied for the money scope, a paused Redis counts degraded and never denies, every wallet meter uses only the approved names and tags.
- `LimiterRedis.java`: the limiter context's own Redis on a fixed host port, with pause, unpause, stop, start and ensureRunning for the failure tests.
- `OutageLogTest.java`: one WARN per window with a suppressed count, one INFO on recovery, nothing when healthy, and once per window against a closed port (fake clock, captured logger).
- `RateLimitConfigTest.java`: wiring only: invalid properties fail the context, defaults with the flag off give no limiter bean, enabled applies the shared client settings.
- `RateLimitDisabledByDefaultTest.java`: in the standard test context there is no limiter or filter bean.
- `RateLimitFailureTest.java`: Redis paused, stopped and restarted: deposits beyond capacity still succeed, health stays UP, one warning, enforcement resumes without restarting the app.
- `RateLimitHttpTest.java`: over HTTP: exactly the capacity then 429 with nothing written, users isolated, reads use another bucket, login limited per IP, health never limited, 429 body shape, a replay consumes a token, and `X-Forwarded-For` is ignored by default (H10).
- `RateLimitLogAndReconnectConfigTest.java`: log-window validation and default (30 s), reconnect back-off capped at 2 s.
- `RateLimiterTest.java`: no Spring: the Lua script and service against a real Redis: exactly capacity allowed under parallel callers, drain, refill, key isolation, TTL, script reload after flush, invalid arguments, fail-open against a closed port.
- `RequestIdRateLimitTest.java`: a 429 still carries the request-id header and exactly one completion line.
- `SharedRedis.java`: one Redis container for the whole test run, without persistence.
