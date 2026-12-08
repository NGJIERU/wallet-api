# outbox

Transactional outbox: events are written in the money transaction and a relay publishes them to Kafka at-least-once, in id order.

- `KafkaOutboxSender.java`: sends one row to the events topic (key = account id, headers `event-id` and `event-type`), waits for the broker ack with a timeout, silences the producer listener, and re-declares the topic before a retry.
- `OutboxMetrics.java`: gauges for unpublished row count and oldest-row age, read with one query and cached 5 s; NaN on a database error.
- `OutboxRelay.java`: publishes unpublished rows in id order, marks a row published only after the ack, stops at the first failure, keeps no last-seen-id cursor, holds no DB transaction during Kafka I/O.
- `OutboxRelayScheduler.java`: dedicated relay thread (a lifecycle, not `@Scheduled`): immediate re-run on a full batch, idle wait, doubling back-off on failure, one warning per failure; only exists when the relay is enabled.
- `OutboxSender.java`: interface for sending one row, returning only after the broker acknowledged it.
- `OutboxWriter.java`: writes one `TransactionCompleted.v1` row per ledger entry inside the money transaction (`MANDATORY`); any failure rolls the money movement back.
