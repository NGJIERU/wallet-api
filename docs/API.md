# Wallet Ledger API reference

Portfolio project with synthetic data only. Do not use real money or real personal data. This page is written by hand from the code and from responses captured on the local production-style stack (15 Dec 2026); if the code and this page disagree, the code is right.

- **Format:** JSON in and out (`Content-Type: application/json`). Timestamps are ISO-8601 in UTC. Amounts are whole **minor units** (2500 = 25.00).
- **Base URL:** the host you were given, for example `https://api.example.com`. Behind the production-style stack only the paths listed here are reachable; the only other paths are the web app's pages and files (`/`, `/login`, `/register`, `/deposit`, `/withdraw`, `/transfer`, `/history*`, `/assets/*`, `/favicon.svg`) and the API playground (`/playground/`); everything else (including `/actuator/metrics`) returns `404 Not found` from the proxy. Request bodies over 1 MB are refused with `413` by the proxy.
- **Endpoints at a glance**

| Method and path | Auth | Purpose |
|---|---|---|
| `POST /auth/register` | no | create a user |
| `POST /auth/login` | no | get an access token |
| `POST /accounts` | yes | open an account in one currency |
| `GET /accounts` | yes | list your accounts |
| `GET /accounts/{id}` | yes | read one of your accounts |
| `POST /accounts/{id}/deposits` | yes + `Idempotency-Key` | add money |
| `POST /accounts/{id}/withdrawals` | yes + `Idempotency-Key` | take money out |
| `POST /transfers` | yes + `Idempotency-Key` | move money between two accounts |
| `GET /accounts/{id}/transactions` | yes | your account's history, newest first, paged by cursor |
| `GET /transactions/{id}` | yes | one transaction, your side only |
| `GET /actuator/health` | no | liveness and readiness |

## Authentication

Register, log in, then send the token on every other call:

```bash
curl -X POST $BASE/auth/register -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password123"}'

TOKEN=$(curl -s -X POST $BASE/auth/login -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password123"}' | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')

curl $BASE/accounts -H "Authorization: Bearer $TOKEN"
```

- The token is a signed JWT (HS256) that lives **900 seconds (15 minutes)**. There is no refresh token and no logout: when it expires, log in again. Tokens are not revocable before they expire.
- There are no roles. Every user can use every endpoint, but only on their own accounts.
- A missing, malformed or expired token gets `401` with a `WWW-Authenticate: Bearer ...` header and the same problem body in every case: `{"detail":"Authentication is required","instance":"/accounts","status":401,"title":"Unauthorized"}`. The body never says why the token was rejected (the header's `error_description` may).

### POST /auth/register
Body: `{"email": "...", "password": "..."}`. Email: valid address, at most 254 characters, stored trimmed and lower-case. Password: 8 to 72 characters.

`201`
```json
{"id": 4, "email": "d1797319279@example.com"}
```
Errors: `400` invalid email or password length, `409` email already registered.

### POST /auth/login
Body: `{"email": "...", "password": "..."}`.

`200`
```json
{"accessToken": "<jwt>", "tokenType": "Bearer", "expiresInSeconds": 900}
```
Errors: `401` `Invalid credentials` (the same answer for an unknown email and a wrong password).

## Accounts

A user has **at most one account per currency**. Currency is a 3-letter upper-case ISO 4217 code (`SGD`, `USD`).

### POST /accounts
Body: `{"currency": "SGD"}`.

`201`
```json
{"id": 3, "currency": "SGD", "balance": 0, "createdAt": "2026-12-15T07:21:31.240257679Z"}
```
Errors: `400` for lower-case or malformed input, `400` `Not a valid ISO 4217 currency code: ZZZ`, `409` `Account in this currency already exists`.

### GET /accounts and GET /accounts/{id}
`GET /accounts` returns a JSON array of the objects above (yours only). `GET /accounts/{id}` returns one. An account that belongs to someone else answers `404 Account not found`, exactly like a missing one, so ids cannot be probed.

## Idempotency (money endpoints)

Deposits, withdrawals and transfers need an `Idempotency-Key` header: 1 to 64 printable ASCII characters, no spaces. Pick a fresh unique value (a UUID is fine) for each *new* operation, and reuse it only to retry the *same* operation.

- A repeat with the same key and the same request returns the **stored response** with its original status: money moves once. The stored body has the same fields and values; its whitespace may differ from the first response.
- The same key with a different method, path or body returns `422` `Idempotency-Key was already used with a different request`.
- Keys are scoped to your user: two users can use the same key string.
- A request that fails (for example `422 Insufficient funds`, or any `400` or `404`) stores nothing, so the same key can be used again for a corrected request.
- If a duplicate arrives while the first is still running, it waits for the first to finish and gets the same response; if the first is still holding the lock after about 2 seconds, it gets `409` `A request with this Idempotency-Key is still being processed`. Retry with the same key.
- Missing key: `400` `Idempotency-Key header is required`. Bad characters: `400` `Idempotency-Key must be 1 to 64 printable ASCII characters with no spaces`.

## Money

Body for deposits and withdrawals: `{"amount": 10000}`. `amount` is required, a whole number from 1 to 10,000,000,000 (100 million major units). Anything else is `400 Invalid request content.`

### POST /accounts/{id}/deposits
```bash
curl -X POST $BASE/accounts/3/deposits -H "Authorization: Bearer $TOKEN" \
  -H "Idempotency-Key: doc-1" -H "Content-Type: application/json" -d '{"amount":10000}'
```
`201`
```json
{"id": "d332f055-5a60-4440-b68c-bfff62347438", "type": "DEPOSIT", "currency": "SGD", "amount": 10000,
 "accountId": 3, "balanceAfter": 10000, "createdAt": "2026-12-15T07:21:31.431233846Z"}
```

### POST /accounts/{id}/withdrawals
Same request and response shape, `"type": "WITHDRAWAL"`. `422` `Insufficient funds` if the balance is too low (balances never go negative).

### POST /transfers
Body: `{"fromAccountId": 1, "toAccountId": 2, "amount": 1200}`. The source must be your account; the destination may be **any** account in the same currency, including another user's.

`201`
```json
{"id": "46a2075a-3cdf-41b1-98e8-bdeddd3e0d95", "type": "TRANSFER", "currency": "SGD", "amount": 1200,
 "fromAccountId": 1, "toAccountId": 2, "fromBalanceAfter": 3800, "createdAt": "2026-12-14T16:13:33.491666836Z"}
```
Errors: `404 Account not found` (source is not yours or does not exist), `404 Destination account N not found` (this reveals whether an account id exists), `400 Cannot transfer to the same account`, `400 Currency mismatch: SGD to USD`, `422 Insufficient funds`.

## Reading history

### GET /accounts/{id}/transactions?limit=20&cursor=...
Newest first. `limit` is 1 to 100 (default 20). Pass the returned `nextCursor` as `cursor` to get the next, older page; `nextCursor` is `null` on the last page.

`200`
```json
{"items": [{"ledgerEntryId": 5, "transactionId": "d332f055-5a60-4440-b68c-bfff62347438", "type": "DEPOSIT",
            "direction": "CREDIT", "amount": 10000, "currency": "SGD", "createdAt": "2026-12-15T07:21:31.431234Z"}],
 "nextCursor": null}
```
`direction` is `CREDIT` (money in) or `DEBIT` (money out) from this account's point of view. Errors: `400 limit must be between 1 and 100`, `400 cursor is not valid`, `400 Failed to convert 'limit' with value: 'abc'`, `404 Account not found` (also for someone else's account).

### GET /transactions/{id}
`{id}` is the transaction UUID. `entries` lists only **your** side of the transaction (one entry for a deposit or withdrawal; for a transfer you see your account's entry, not the other party's).

`200`
```json
{"id": "d332f055-5a60-4440-b68c-bfff62347438", "type": "DEPOSIT", "currency": "SGD", "amount": 10000,
 "createdAt": "2026-12-15T07:21:31.431234Z", "entries": [{"accountId": 3, "direction": "CREDIT"}]}
```
Errors: `404 Transaction not found` (unknown, or none of its entries is yours), `400` if the id is not a UUID.

## Errors

Every error uses the RFC 9457 problem format, `Content-Type: application/problem+json` (the proxy's own `404 Not found` and `413` are the exceptions):

```json
{"detail": "Account not found", "instance": "/accounts/999999/transactions", "status": 404, "title": "Not Found"}
```

| Status | When |
|---|---|
| 400 | invalid body or parameter (`Invalid request content.`, `Failed to read request` for broken JSON), bad `Idempotency-Key`, invalid transfer, bad `limit` or `cursor` |
| 401 | wrong credentials at login (`Invalid credentials`), or a missing, malformed or expired token (`Authentication is required`) |
| 404 | account or transaction not found or not yours; path not on the allow-list (plain text `Not found` from the proxy) |
| 409 | email or account already exists; `A request with this Idempotency-Key is still being processed`; `The account is busy, retry the request`; `The accounts are busy, retry the request` |
| 413 | body over 1 MB (from the proxy) |
| 415 | `Content-Type` is not JSON |
| 422 | `Insufficient funds`; idempotency key reused with a different request |
| 429 | rate limit exceeded |
| 500 | `The request could not be completed` (details are logged, never sent) |

The two "busy" 409s mean concurrent requests could not get the account locks in time; retry the same request with the same key.

## Rate limiting

Token buckets in Redis. Every response from a limited endpoint carries `X-RateLimit-Remaining`. When the bucket is empty you get `429` with the usual problem body (`detail`: `Rate limit exceeded, retry later`), `X-RateLimit-Remaining: 0` and a `Retry-After` header in seconds.

| Bucket | Applies to | Counted per | Default capacity and refill |
|---|---|---|---|
| auth | `/auth/*` | client IP address | 10, then 10 per minute |
| money | `POST` deposits, withdrawals, transfers | user | 20, then 5 per second |
| default | every other authenticated call | user | 60, then 20 per second |

- It counts **requests**, not operations: an invalid request and an idempotent replay each use a token.
- Health checks and `/error` are never limited.
- If Redis is down the limiter lets requests through (fail open) and the `X-RateLimit-Remaining` header is absent.
- The auth bucket follows the client address the proxy reports, so a client that holds several addresses (IPv4 and IPv6, or a phone rotating IPv6 addresses) has a bucket per address.
- Deployments can change the numbers (`app.ratelimit.*`); the table shows the defaults in code.

## Other headers

- `X-Request-Id`: on every response. Send your own (letters, digits, `.`, `_`, `-`, up to 64 characters) to have it echoed, otherwise the server generates one. Quote it when you report a problem.

## Health

`GET /actuator/health` returns the service status without authentication and is not rate limited.
