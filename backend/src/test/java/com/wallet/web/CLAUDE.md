# web (tests)

- `ApiExceptionHandlerTest.java`: domain errors map to the documented statuses; only a lock timeout becomes 409; unexpected errors are 500 and never leak their message.
- `MetricsEndpointTest.java`: `/actuator/metrics` needs a token and lists the `wallet.*` meters; a single meter is readable.
- `RequestIdTest.java`: generated and echoed request ids, unsafe supplied ids replaced and never logged, 401 still gets the header and one completion line, MDC cleared after the request.
- `RequestLeakTest.java`: error paths (duplicate email, wrong password, key reuse, insufficient funds, lock timeout) leak no email, password, Idempotency-Key or token into the log.
- `UnauthorizedBodyTest.java`: a missing, malformed or expired token gets a 401 with a problem-JSON body and the `WWW-Authenticate` header, and the body never says why the token was rejected.
- `UserIdMdcTest.java`: completion line carries the right user id, MDC is not left set, and the user-id filter is registered once and is not a bean.
