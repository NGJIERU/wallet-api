# Interview preparation: design questions

Questions only. Answer each one in your own words under its question, in the `Answer:` line. After that, ask Claude to interview you on them.

## 1. Auth
1. Why HS256 and not RS256? What breaks if the secret leaks?
   Answer:
2. Why 15-minute tokens with no refresh and no revocation? What would you add first?
   Answer:
3. Why does `/accounts/{id}` for someone else's account return 404 and not 403?
   Answer:
4. Why does the 401 body hide the reason while the `WWW-Authenticate` header does not?
   Answer:

## 2. Idempotency
1. Why claim the key inside the money transaction and not before it?
   Answer:
2. Why does a failed request leave no key behind?
   Answer:
3. What happens when the same key arrives twice at once? Why wait about 2 seconds and then answer 409?
   Answer:
4. Why 422 for the same key with a different body?
   Answer:

## 3. Concurrency
1. Why `FOR NO KEY UPDATE`, and not `FOR UPDATE` or optimistic locking?
   Answer:
2. Why lock rows `ORDER BY id`? Draw the deadlock it prevents.
   Answer:
3. Why retry on SQLSTATE `40P01` and `40001` but not `55P03`?
   Answer:
4. What do the 13 concurrency tests prove, and what do they not prove?
   Answer:

## 4. Ledger
1. Why does a deposit have a single-sided entry? How does the audit query still prove integrity?
   Answer:
2. Why are amounts integers in minor units?
   Answer:
3. Why cursor pagination by `ledgerEntryId` and not offset?
   Answer:

## 5. Outbox and Kafka
1. Why an outbox and not publishing inside the transaction? What is at-least-once, and where does the duplicate go?
   Answer:
2. How does the consumer stay idempotent (`processed_events` and the UNIQUE `event_id`)?
   Answer:
3. What does the dead-letter topic catch? What happens with only one relay instance?
   Answer:
4. Why Kafka for this at all?
   Answer:

## 6. Rate limiter
1. Why a Lua token bucket, and why Redis `TIME` and not the app clock?
   Answer:
2. Why fail-open? When is that the wrong choice?
   Answer:
3. Why is the login bucket per IP and the money bucket per user?
   Answer:
4. What does the limiter count? What did the load run show about it?
   Answer:

## 7. Deployment
1. Why `forward-headers-strategy: native` and not `framework`? How did you prove the real client IP?
   Answer:
2. Why Caddy with a path allow-list? Why no IPv6 record? Why was the tunnel only a trial?
   Answer:
3. What can lose data on this server, and what would you fix first?
   Answer:
4. What does your load number prove, and what does it not prove?
   Answer:

## 8. Migration and process
1. What changed moving from Boot 3.4.1 to 4.1.2, and how did you know behaviour stayed the same?
   Answer:
2. What would you do differently if this held real money?
   Answer:
