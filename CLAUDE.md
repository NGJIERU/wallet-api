# wallet-api

Wallet ledger API (portfolio project, synthetic data only, not for real funds): accounts, idempotent deposits, withdrawals and transfers, with an outbox that feeds Kafka and a Redis rate limiter.

## Tech stack
- Java 21 exactly (maven-enforcer fails the build on any other major version), Maven 3.9, Spring Boot 4.1.2.
- PostgreSQL 16 with Flyway migrations, Spring Data JPA, Spring Security with JWT (oauth2 resource server).
- Kafka (`apache/kafka:4.2.2`, single-node KRaft) for the outbox relay, consumer and dead-letter topic.
- Redis 7.2 (Lua token bucket) for rate limiting, fail-open.
- Actuator and Micrometer for metrics; JSON logs in Compose.
- Tests: JUnit 5 and Testcontainers (real Postgres, Kafka and Redis containers).

## How to run the app
```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)   # every new terminal, macOS
docker compose up --build                           # Postgres, Kafka, Redis and the app
curl http://localhost:8081/actuator/health          # compose maps the app to host port 8081
```

## How to run the tests
Needs a running Docker daemon (Testcontainers).
```bash
cd backend
mvn verify                       # full suite
mvn test -Dgroups=concurrency    # only the concurrency-tagged tests
```

## How to run the frontend
Needs Node 22 or newer and the API running on port 8081.
```bash
cd frontend
npm ci
npm run dev                      # http://localhost:5173
```

## Working rules for this repo
- Global git rules in `~/.claude/CLAUDE.md` apply: no commit, push, stage, reset, rebase or stash without explicit permission; show a plan first; one change at a time.
- Every source folder has its own `CLAUDE.md`. Update it in the same step whenever a file or folder is created, renamed, moved or deleted.
- Do not describe a file you have not read.

## Layout
- `backend/src/main/java/com/wallet` has one package per feature (account, auth, common, config, idempotency, metrics, notification, outbox, ratelimit, transaction, user, web).
- `backend/src/main/resources` holds `application.yml`, Flyway migrations and the Lua script.
- `backend/src/test/java/com/wallet` mirrors the main packages, plus `concurrency`, `kafka`, `resilience` and `spike`.
- `docs` holds the hand-written API reference (`API.md`) and read-only SQL audit queries; `.github` holds CI and Dependabot config; `deploy` holds files mounted by `docker-compose.prod.yml`, the runbook, `playground/` (static test page served at `/playground/`) and `load/` (k6 script).
- `backend` holds the Spring Boot API (`pom.xml`, `Dockerfile`, `src/`); see `backend/CLAUDE.md`.
- `frontend` holds the React web app (Vite, TypeScript), served at `/` by Caddy in the production stack; see `frontend/CLAUDE.md`.

## Files in this folder
- `.gitignore`: git ignore rules (backend/target/, .idea/, *.iml, .vscode/, .DS_Store, .env, *.log, frontend/node_modules/, frontend/dist/).
- `.env.example`: template for `.env` (git ignores the real one): `DB_PASSWORD`, `JWT_SECRET`, Caddy address and bind settings, optional portfolio website address and folder, optional AI LMS address, backup interval; used by `docker-compose.prod.yml`.
- `README.md`: public description, quickstart, concurrency proof, outbox, rate limiting and observability write-ups with limitations and design decisions.
- `STATUS.md`: local working log (git ignores it): gates, evidence, findings, hours, problems and solutions. Parts are stale, so check dates.
- `WP1_context.pdf`: PDF context document for work package 1 (could not be opened in this environment, contents not verified).
- `WP2_context.pdf`: PDF context document for work package 2 (could not be opened in this environment, contents not verified).
- `docker-compose.prod.yml`: production-style stack (project `wallet-prod`): Postgres and Kafka with volumes, Redis, the app behind Caddy, a nightly backup job, and an optional Cloudflare quick tunnel (`--profile tunnel`); only Caddy publishes ports (localhost by default); required secrets come from `.env`. Builds the Caddy image with the web app from `frontend/Dockerfile`. Mounts `deploy/Caddyfile`, `deploy/playground/`, `deploy/backup.sh` and, when `PORTFOLIO_DIR` is set, the portfolio website folder. Caddy also joins the external network `lms-edge` to reach the AI LMS backend, so that network must exist.
- `docker-compose.yml`: dev stack with Postgres (host port 5433), Kafka (9094), Redis (internal only) and the app (host port 8081); dev-only secrets.
