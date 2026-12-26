# src/main/resources/db/migration

Flyway schema migrations, applied in version order at start-up. Never edit an applied migration; add a new version.

- `V1__init_schema.sql`: core schema: `users`, `accounts` (balance >= 0 check, one account per currency per user), `transactions`, append-only `ledger_entries` (index for cursor pagination), `idempotency_keys` (stored response per user and key), `outbox_events` (partial index on unpublished rows) and `processed_events` (consumer dedupe).
- `V2__notifications.sql`: `notifications` table written by the idempotent consumer, with `event_id` UNIQUE as a second dedupe defence and an index on (`user_id`, `id` DESC).
