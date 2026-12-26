# auth

Registration and login; issues HS256 JWT access tokens.

- `AuthController.java`: `POST /auth/register` (201) and `POST /auth/login`.
- `AuthService.java`: normalizes email, BCrypt-hashes the password, lets the UNIQUE constraint decide duplicates, gives the same error for unknown email and wrong password, and builds the HS256 token (`sub` = user id).
- `DuplicateEmailException.java`: email already registered.
- `InvalidCredentialsException.java`: login failed (same message for every cause).
- `LoginRequest.java`: login body (email, password, not blank).
- `RegisterRequest.java`: register body (valid email up to 254 chars, password 8 to 72 chars).
- `RegisterResponse.java`: id and email of the new user.
- `TokenResponse.java`: access token, token type and lifetime in seconds.
