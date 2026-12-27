# Origin of the moved code

This repository was started on 27 December 2026. The files below come from an earlier project,
ArrivalPAY, and were written before that. Everything that is not listed here is new.

Each file was first copied byte for byte from commit `20e84ec` of the earlier repository, in one
commit named `chore: import September modules unchanged`. A separate commit then adapted them, so
its diff shows exactly what changed.

"Last changed" is the commit in the earlier repository that last touched the file: `78a3137` and
`b135273` are from 20 September 2026, `20e84ec` is from 23 December 2026.

## packages/core

| File                                  | Earlier path                                    | Last changed | What changed here                                                                                                                       |
| ------------------------------------- | ----------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `src/amount/amount.ts`                | `src/utils/amount.ts`                           | `78a3137`    | Formatting only                                                                                                                         |
| `src/amount/amount.test.ts`           | `src/utils/amount.test.ts`                      | `78a3137`    | Import path                                                                                                                             |
| `src/format/hex.ts`                   | `src/services/soroban/types.ts`                 | `78a3137`    | Kept only the 32-byte hex functions, renamed, with `Uint8Array` in place of `Buffer`. The state tables of the earlier contract are gone |
| `src/format/hex.test.ts`              | `src/services/soroban/types.test.ts`            | `78a3137`    | New names; state table tests removed; one test added                                                                                    |
| `src/payment-request/request.ts`      | `src/features/arrival-services/request.ts`      | `78a3137`    | The asset, its issuer and the page address are parameters                                                                               |
| `src/payment-request/request.test.ts` | `src/features/arrival-services/request.test.ts` | `78a3137`    | Passes the asset and the page address; two tests added                                                                                  |

## packages/stellar

| File                                | Earlier path                              | Last changed | What changed here                                                                                                                                                                                                  |
| ----------------------------------- | ----------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/network/endpoints.ts`          | `src/config/env.ts`                       | `78a3137`    | `knownEndpoint` unchanged. Next.js variables, Anchor address and earlier contract id removed                                                                                                                       |
| `src/network/endpoints.test.ts`     | `src/config/env.test.ts`                  | `78a3137`    | Endpoint tests use the Horizon address; contract id tests removed                                                                                                                                                  |
| `src/network/testnet.ts`            | `src/config/network.ts`                   | `78a3137`    | USDC, Anchor and contract id values removed                                                                                                                                                                        |
| `src/network/horizon.ts`            | `src/services/stellar/client.ts`          | `78a3137`    | Import path                                                                                                                                                                                                        |
| `src/network/rpc.ts`                | `src/services/soroban/client.ts`          | `78a3137`    | The fixed contract is gone                                                                                                                                                                                         |
| `src/network/transactions.ts`       | `src/services/stellar/transactions.ts`    | `78a3137`    | Import paths and one comment                                                                                                                                                                                       |
| `src/network/invocations.ts`        | `src/services/soroban/intents.ts`         | `78a3137`    | Kept `loadAccount` and the order of the checks. The contract id and the fee limit are parameters. New: a check that the sender is the only signer, archived data, a busy server. Reading needs no account any more |
| `src/network/submission.ts`         | `src/services/soroban/intents.ts`         | `78a3137`    | `submitInvocation` was here with `pollResult`. Rewritten: after any doubt it looks for the hash on chain and only repeats the same envelope                                                                        |
| `src/network/submission.test.ts`    | `src/services/soroban/submission.test.ts` | `78a3137`    | The first test, with a stand-in for the network because the result is now looked up. The others are new                                                                                                            |
| `src/errors/stellar-error.ts`       | `src/services/stellar/errors.ts`          | `78a3137`    | Plain class field, one sentence without "USDC", one type annotation                                                                                                                                                |
| `src/errors/contract-error.ts`      | `src/services/soroban/errors.ts`          | `78a3137`    | New error table (101–120) with plain sentences, two token errors, more codes, plain class field, `safeError` renamed to `safeContractError`                                                                        |
| `src/errors/contract-error.test.ts` | `src/services/soroban/errors.test.ts`     | `78a3137`    | Codes 101–120; two tests added                                                                                                                                                                                     |
| `src/accounts/account.ts`           | `src/services/stellar/account.ts`         | `78a3137`    | The asset is a parameter; field names no longer say USDC; the asset search is its own function                                                                                                                     |
| `src/accounts/account.test.ts`      | `src/services/stellar/account.test.ts`    | `78a3137`    | Asset name and import paths                                                                                                                                                                                        |
| `src/accounts/trustline.ts`         | `src/services/stellar/trustline.ts`       | `20e84ec`    | The asset is a parameter                                                                                                                                                                                           |
| `src/accounts/trustline.test.ts`    | `src/services/stellar/trustline.test.ts`  | `78a3137`    | Asset name and import paths                                                                                                                                                                                        |
| `src/first-days/payment.ts`         | `src/services/stellar/arrival-payment.ts` | `78a3137`    | The asset is a parameter; the asset search comes from `accounts`. Its tests are new                                                                                                                                |
| `test/fixtures/stellar-account.ts`  | `tests/fixtures/stellar-account.ts`       | `78a3137`    | Asset name `TESTUSD`                                                                                                                                                                                               |

## Other files

| File                                                 | Earlier path                                       | Last changed | What changed here                                                                                                                                                            |
| ---------------------------------------------------- | -------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.gitignore`                                         | `.gitignore`                                       | `b135273`    | Added `*.pdf`                                                                                                                                                                |
| `Cargo.toml`, release profiles                       | `Cargo.toml`                                       | `78a3137`    | Nothing in `[profile.release]` and `[profile.release-with-logs]`; the rest of the file is new                                                                                |
| `scripts/lib/testnet-setup.ts`                       | `tests/live/soroban-intent.test.ts`                | `78a3137`    | Kept the setup sequence (funding, trustline, issuing, token contract) as functions; the token contract is sent through `SigningSession`; the earlier contract calls are gone |
| `contracts/arrivalpay/src/test/setup.rs`, `money.rs` | `contracts/conditional-payment-intent/src/test.rs` | `78a3137`    | Only the idea of the token setup and `mint` helpers; `mint` now takes one exact signature instead of a mocked approval of everything                                         |
