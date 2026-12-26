# outbox (tests)

- `OutboxApiTest.java`: a deposit then a transfer through the real controllers write the expected events and payloads.
- `OutboxFailureTest.java`: a failing outbox insert (injected with a DB trigger) rolls the whole money movement back.
- `OutboxMetricsTest.java`: the two outbox gauges against the database with a fake clock: values match, the 5 s cache window holds, a database error gives NaN without throwing or logging per call.
- `OutboxRelayFailureTest.java`: relay failure semantics: unreachable broker marks nothing, the batch stops at the first failure, a failure between publish and mark gives a duplicate never a loss, a late-committed lower id is not skipped, a missing topic is recreated.
- `OutboxRelaySchedulerTest.java`: no Spring Boot context: scheduler absent when off, runs the relay when on, back-off doubles to the maximum, a full batch runs again immediately.
- `OutboxRelayTest.java`: the real relay against the real broker: a deposit is published once with key, headers and payload and marked; a transfer is published as a debit and a credit.
- `OutboxServiceTest.java`: events written by the services: one per ledger entry, none on insufficient funds, replay or key reuse, payload content.
- `RelayMetricsTest.java`: relay counters (published, failed) with a fake sender and its own registry, including a database error counted once.
- `RelaySupport.java`: test helpers: drain the relay, and read the shared topic filtered by key, with bounded waits and no sleeps.
