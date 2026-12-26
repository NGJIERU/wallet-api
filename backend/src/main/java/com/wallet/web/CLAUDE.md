# web

Cross-cutting web layer: error mapping and request logging filters.

- `ApiExceptionHandler.java`: maps domain exceptions to RFC 7807 `ProblemDetail` responses (409 duplicates and contention, 404 not found, 400 invalid input, 401 bad credentials, 422 insufficient funds and key reuse); a lock timeout becomes 409, any other unexpected error is logged and returned as a generic 500.
- `RequestIdFilter.java`: outermost filter (order -200): sets and echoes `X-Request-Id` (client value only if it matches a strict whitelist, else a UUID), writes one completion line per request except health probes, clears the MDC.
- `UserIdMdcFilter.java`: puts the authenticated user id into the log context; created in `SecurityConfig`, deliberately not a bean.
