# deploy/load

Load-test script for the production-style stack; not mounted by Compose, run by hand.

- `mini-load.js`: k6 script: sets up 12 throwaway users, then 5 minutes of deposits, transfers and reads (12 virtual users); counts `429` and unexpected answers separately and aborts at 50 unexpected answers.
