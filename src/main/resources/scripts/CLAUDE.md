# src/main/resources/scripts

Lua scripts executed inside Redis so a check-and-update runs atomically.

- `token_bucket.lua`: token bucket with cost 1: takes a key, capacity and refill rate, uses Redis `TIME`, starts a new bucket full, and returns allowed (0/1), remaining tokens and retry-after in ms; the key expires when the bucket would be full again.
