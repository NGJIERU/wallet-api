# frontend/src/movemoney

Deposit, withdraw and transfer. Each has three steps on one page: form, confirm, receipt.

- `MoveMoneyPage.tsx`: loads the accounts and switches between the steps; used by `/deposit`, `/withdraw` and `/transfer` (`?account=3` picks the account).
- `MoneyForm.tsx`: the form and its checks; makes a new `Idempotency-Key` on every "Continue".
- `ConfirmStep.tsx`: shows the details and sends the request. Every retry uses the same key. After an unclear answer (no connection, 5xx, 409) "Back" is hidden, because the money may already have moved.
- `Receipt.tsx`: the result with date, new balance and reference.
- `Details.tsx`: label and value rows for confirm and receipt.
- `StepTitle.tsx`: heading that takes the focus when a step opens.
- `operation.ts`: types, key generation, the API calls and the rule for an unclear answer.
- `MoveMoney.test.tsx`: tests with a fake `fetch`.
