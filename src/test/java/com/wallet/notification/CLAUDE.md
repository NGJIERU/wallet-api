# notification (tests)

- `ConsumerMetricsTest.java`: consumer outcome counters (processed, duplicate, skipped; dead_lettered only after the dead-letter publish succeeds), each test with its own registry.
- `NotificationConsumerLifecycleTest.java`: lifecycle with a stubbed registry and container (no Spring): failed first start is reset and retried, `start()` never throws or blocks, stop ends the retry thread, `stop()` does not throw when the registry fails.
- `NotificationFullChainTest.java`: the extra context with relay and consumer on: exactly one notification per ledger entry in order for a random workload, poison record dead-lettered while the next event still works, unclearable retryable failure dead-lettered, dead-letter topic has matching partitions.
- `NotificationHandlerTest.java`: handler against a real database: one marker and one correct notification, same event twice gives one, failed insert leaves no marker, extra payload field ignored, malformed payloads and bad event-id headers are poison.
- `NotificationListenerTest.java`: the listener adapter's real code path: same event delivered twice gives one notification, poison and missing-header records raise the non-retryable exception.
- `NotificationMessagesTest.java`: pure unit tests of message rendering (deposit, withdrawal, transfer, zero-decimal currencies, unknown currency fallback).
- `NotificationTestData.java`: helper that builds a `TransactionCompleted.v1` payload JSON with a fixed microsecond timestamp.
