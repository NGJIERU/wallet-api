# notification

Idempotent Kafka consumer that turns each outbox event into one notification row, with retries and a dead-letter topic.

- `NotificationConsumerConfig.java`: listener container factory and error policy: exponential-backoff retries, then publish to the `-dlt` topic; poison events are not retried; offset committed after recovery.
- `NotificationConsumerLifecycle.java`: starts the listener container on its own thread and retries with back-off, so a broker that is down at start-up never aborts the app; only exists when the consumer is enabled.
- `NotificationHandler.java`: in one DB transaction inserts the `processed_events` marker and the notification; a second delivery of the same event does nothing; never logs the payload.
- `NotificationListener.java`: thin `@KafkaListener` adapter that reads the event-id and event-type headers and calls the handler; the offset is committed after the handler's DB commit; counts outcomes.
- `NotificationMessages.java`: renders the short notification text (Received, Sent or Withdrew plus amount in the currency's decimals).
- `PoisonEventException.java`: a record that can never be processed (bad JSON, missing field, bad header); goes straight to the dead-letter topic.
