# spike (tests)

Investigation tests that record how Postgres failures reach Java.

- `DeadlockSurfacingTest.java`: opposite lock order deadlocks and Postgres kills exactly one victim (SQLSTATE 40P01).
- `LockTimeoutSpikeTest.java`: shows how a lock timeout (55P03) surfaces at the service layer.
