# src/test/java/com/wallet

Shared test base and the schema check. Sub-packages mirror the main packages (each has its own CLAUDE.md).

- `AbstractIntegrationTest.java`: base class for integration tests: `@SpringBootTest` with relay and consumer off, one shared Postgres 16 container (`max_connections=200`) and one shared Kafka container (`apache/kafka:4.2.2`, topic auto-creation off), reconciliation check after every test.
- `Reconciliation.java`: asserts SUM(CREDIT) - SUM(DEBIT) equals the balance, for given accounts or for every account.
- `ReconciliationExtension.java`: JUnit extension that runs the global reconciliation after each test and fails the test that broke it.
- `SchemaMigrationTest.java`: booting against real Postgres proves Flyway applies the migrations and Hibernate validation accepts the mappings; checks the tables exist.
