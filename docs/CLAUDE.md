# docs

Operator documentation and helper queries that are not part of the build.

- `API.md`: hand-written API reference: every endpoint with request and response examples captured from the running stack, authentication, idempotency rules, error table and rate-limit buckets.
- `chain-audit.sql`: read-only audit queries to run after load or failure tests: reconciliation (balance vs ledger sum), ledger = outbox = notifications = processed events counts, unpublished outbox rows, duplicate notification event ids.
- `INTERVIEW.md`: design questions for interview practice, questions only; the owner writes the answers.
