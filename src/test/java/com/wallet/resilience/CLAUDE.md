# resilience (tests)

- `BrokerOutageResilienceTest.java`: whole-chain test (FT1 to FT4) against its own broker that is paused before the context starts and unpaused later: money endpoints keep working and health stays UP, then the relay publishes and the consumer writes every notification without a restart. Uses its own Spring context and bounded waits.
