# .github

GitHub configuration for the repository: automated dependency updates and the CI workflow folder.

- `dependabot.yml`: weekly Dependabot updates for Maven, GitHub Actions and Docker; ignores major bumps of the Spring Boot parent, `eclipse-temurin` and `maven` images.
- `workflows/`: CI workflow (has its own CLAUDE.md).
