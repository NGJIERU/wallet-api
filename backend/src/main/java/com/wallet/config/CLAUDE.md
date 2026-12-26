# config

Spring configuration beans for security, JWT and Kafka topics.

- `JwtProperties.java`: `app.jwt.*` binding; refuses to start if the secret is under 32 bytes.
- `KafkaTopicConfig.java`: declares the events topic and its `-dlt` dead-letter topic (3 partitions, replication factor 1).
- `ProblemJsonAuthenticationEntryPoint.java`: the 401 answer for a missing, malformed or expired token: keeps Spring's `WWW-Authenticate` challenge and adds a problem-JSON body that never says why the token was rejected (not a bean; registered in `SecurityConfig`).
- `SecurityConfig.java`: stateless filter chain (CSRF off, `/auth/**`, health and `/error` open, rest authenticated, JWT resource server), adds the user-id log filter and, when a limiter bean exists, the rate-limit filter after bearer authentication (both deliberately not beans); also the HS256 key, JWT encoder and decoder, and the BCrypt encoder.
