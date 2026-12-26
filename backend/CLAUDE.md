# backend

The wallet API: a Spring Boot 4.1.2 service on Java 21. Run Maven from this folder.

- `Dockerfile`: two-stage build (Maven 3.9 on Temurin 21, then a Temurin 21 JRE running the jar as a non-root user on port 8080); the compose files build it with `backend/` as the context.
- `pom.xml`: Maven build, version 0.1.0, Spring Boot 4.1.2 parent, dependencies and the Java 21 enforcer rule.
- `src/`: main code and tests (`src/main/java/com/wallet`, `src/main/resources`, `src/test/java/com/wallet`).
