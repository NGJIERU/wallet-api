# docs

Operator documentation and helper queries that are not part of the build.

- `chain-audit.sql`: read-only audit queries to run after load or failure tests: reconciliation (balance vs ledger sum), ledger = outbox = notifications = processed events counts, unpublished outbox rows, duplicate notification event ids.
