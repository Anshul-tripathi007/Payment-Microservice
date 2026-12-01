# Payment Microservice — API Test Report

**Date:** 2026-11-30 **Target:** `http://localhost:3000` (running `server.js`, MongoDB Atlas `cluster0`, db `test`)
**Result:** **54 / 58 passed** — 4 failures, all real defects (2 critical).

## Endpoints covered

| Endpoint | Auth | Cases | Pass |
|---|---|---|---|
| `POST /auth/register` | none | 13 | 13 |
| `POST /auth/login` | none | 7 | 7 |
| `POST /account/register` | JWT (Bearer or cookie) | 8 | 8 |
| `POST /transaction/system/initial-funds` | JWT, system user only | 10 | 10 |
| `POST /transaction/new` | JWT | 18 | 14 |
| General (404, wrong method) | — | 2 | 2 |

## Failures

### 1. CRITICAL — Double-spend under concurrent requests (`/transaction/new`)
Account B1 held **200**. Five parallel transfers of **150** (distinct idempotency keys) were sent.
**All 5 returned 201** → B1 balance is now **−550** (confirmed via `getBalance()`).
**Cause:** the balance check (`transactionController.js` step 4) runs *before* and *outside* the Mongo session, with no lock on the account, so every request sees the same balance.
**Fix:** do the balance check inside the transaction and serialize per account — e.g. inside the session, `findOneAndUpdate` a version/lock field on the `fromAccount` document (forces a write conflict on concurrent txns, and the retry re-checks balance), or keep a `balance` field updated with `{$inc}` guarded by `{balance: {$gte: amount}}`.

### 2. CRITICAL — NoSQL injection via `idempotencyKey` leaks other users' transactions
Request by ordinary user B: `{"fromAccount": B1, "toAccount": A1, "amount": 1, "idempotencyKey": {"$ne": null}}`
→ **200 "Transaction already completed"** returning a transaction between the **system account and another user** (amount 10000).
**Cause:** `idempotencyKey` is never type-checked and goes straight into `Transaction.findOne({ idempotencyKey })`.
**Fix:** require `typeof idempotencyKey === "string"` (and a length limit); consider `mongoose.set('sanitizeFilter', true)`. Also scope the idempotency lookup to the caller's `fromAccount`.

### 3. MEDIUM — Self-transfer allowed (`fromAccount == toAccount`)
Returns 201 and writes a DEBIT + CREDIT pair on the same account. Add a `fromAccount !== toAccount` check → 400.

### 4. MEDIUM — Idempotency key reused with a different payload
Same key, amount 1 instead of 250 → 200 returning the original 250 transaction. Clients get no signal that their request was not executed. Compare stored `fromAccount/toAccount/amount` and return **409/422** on mismatch.

## Other observations (tests passed, but worth fixing)

- **Stack traces leaked:** malformed JSON returns Express's HTML error page with the full stack trace and file paths. Add a JSON error handler and run with `NODE_ENV=production`.
- **No global error handler:** unknown routes return HTML, not JSON; any thrown DB error would surface the same HTML page.
- **`amount: 0`** returns "fromAccount, toAccount, amount, idempotencyKey are required" (the falsy check fires before the positive-number check) — misleading message.
- **Typo:** "Insufficient **balnce**", "transation".
- **System user has 2 accounts**; `initial-funds` uses `Account.findOne({user})`, so which one is debited is arbitrary.
- **`api.data.txt` is stale:** its tokens expired on 2026-11-29 and the user IDs no longer exist in the DB (system user is now `6b0d7696a7f8a5b4b9c5191d`). It also stores live JWTs in plain text in the repo folder — add it to `.gitignore`.
- **Registration emails** are sent on every signup (fire-and-forget); tests used `@example.com` addresses.

## What passed (highlights)
- Validation on all inputs (missing fields, bad email, short password, non-numeric/negative amounts, invalid ObjectIds).
- Duplicate-email detection is case- and whitespace-insensitive; login is case-insensitive.
- Auth rejects: missing, garbage, expired, wrong-secret, and deleted-user tokens. Both Bearer and cookie auth work.
- `systemUser: true` in the signup body is ignored; normal users get 403 on the system route.
- Ownership check: user B cannot send from user A's account (403).
- Insufficient-balance and idempotent replay (same payload) behave correctly.

## Test data left in the DB
Run id `mx3axw30` (plus one earlier partial run `mx3axauo`): users `alice.*`, `bob.*`, `sneaky.*@example.com`, their accounts, and the resulting transactions/ledger entries — including B1's negative balance from test #1. Ledger entries are immutable by design, so remove them directly in Atlas if needed.

*Test script: `apitest.js` (Node 24, built-in `fetch`); raw results in `results.json`.*
