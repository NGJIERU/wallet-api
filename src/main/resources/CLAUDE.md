# src/main/resources

Runtime configuration and non-Java resources packaged with the app.

- `application.yml`: Spring config: Postgres via `DB_*` env vars, Hibernate `ddl-auto: validate` (Flyway owns the schema), Kafka producer and consumer settings, Hibernate JDBC error logger off, actuator exposure (health and metrics only), graceful shutdown, and the `app.*` properties for rate limit, notifications consumer, outbox relay and JWT (`JWT_SECRET` has no default).
- `db/migration/`: Flyway migrations (has its own CLAUDE.md).
- `scripts/`: Lua scripts loaded by the app (has its own CLAUDE.md).
