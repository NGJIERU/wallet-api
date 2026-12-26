# .github/workflows

GitHub Actions workflows.

- `ci.yml`: runs on push to `main` and on pull requests; two jobs on ubuntu-24.04. `build-and-test`: with Temurin 21 and Maven cache it runs `mvn -B verify` from `backend/` (Testcontainers uses the runner's Docker daemon). `frontend`: with Node 24 it runs the frontend tests and build, then builds the Caddy image and validates `deploy/Caddyfile` with it.
