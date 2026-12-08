# account

User accounts (one per user and currency, balance in minor units) and the exceptions the money flows throw about accounts.

- `Account.java`: JPA entity for `accounts`; `credit`/`debit` change the balance and must only be called under the row lock.
- `AccountController.java`: `POST/GET /accounts` and `GET /accounts/{id}`; user id always comes from the verified JWT.
- `AccountNotFoundException.java`: account missing or owned by someone else (same error, so ids can't be probed).
- `AccountRepository.java`: JPA repository; ownership check without loading the entity, and the id-ordered pessimistic lock query used to avoid deadlocks.
- `AccountResponse.java`: API response record built from an `Account`.
- `AccountService.java`: create (validates ISO currency, unique constraint decides duplicates), list and get with ownership filter.
- `CreateAccountRequest.java`: request body with a validated 3-letter uppercase currency.
- `DestinationAccountNotFoundException.java`: transfer target account does not exist.
- `DuplicateAccountException.java`: the user already has an account in that currency.
- `InsufficientFundsException.java`: a debit would take the balance below zero.
- `InvalidCurrencyException.java`: currency code is not a valid ISO 4217 code.
