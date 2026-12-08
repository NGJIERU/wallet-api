# account (tests)

- `AccountBalanceTest.java`: unit test of credit and debit rules (exact-balance debit allowed, overdraw throws and changes nothing, non-positive amounts rejected).
- `AccountIntegrationTest.java`: HTTP tests: create, duplicate currency 409, list only own accounts, other user's account 404, invalid currency 400.
