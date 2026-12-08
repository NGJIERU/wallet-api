# .github/workflows

GitHub Actions workflows.

- `ci.yml`: runs on push to `main` and on pull requests; on ubuntu-24.04 with Temurin 21 and Maven cache it runs `mvn -B verify` (Testcontainers uses the runner's Docker daemon).
