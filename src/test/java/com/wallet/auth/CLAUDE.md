# auth (tests)

- `AuthIntegrationTest.java`: HTTP tests: password stored as a BCrypt hash, duplicate email in another case 409, bad email or short password 400, login returns a token, wrong password and unknown email give identical 401, missing or tampered token 401.
