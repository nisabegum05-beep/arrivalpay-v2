# The ArrivalPay contract

A school promises to refund a fee if a visa is refused. When the refusal is proven from the
official list, the family receives the full promised amount from money that an agent keeps ready in
the contract, and the school then owes that amount to the agent.

The contract is the refund part of ArrivalPay. The payments of the first days, which continue after the
decision, do not use it. The contract knows a school and a family only by their addresses and a visa
office only by a hash, so no country and no kind of school is built in.

One contract belongs to one agent. Its token, agent, three checkers, times and rates are fixed at
deployment. No call can upgrade the contract, change an address or move money to anyone other than
the recorded family, the agent or the contract itself.

## Who may call what

| Call                                                                 | Signature needed | What it does                                                                      |
| -------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------- |
| `__constructor`                                                      | the deployer     | Stores the setup, once                                                            |
| `set_limit`                                                          | agent            | Sets how much the open promises of a school may add up to                         |
| `announce_withdraw`                                                  | agent            | Announces that money will leave the reserve                                       |
| `withdraw`                                                           | agent            | Takes out announced money after the waiting time                                  |
| `promise`                                                            | school           | Promises an amount to a family                                                    |
| `confirm_list`                                                       | checker          | Confirms the fingerprint of a published list. It counts after two checkers        |
| `settle`                                                             | nobody           | Proves a decision. Money only goes to the family in the promise                   |
| `pay`                                                                | the payer        | Pays what is owed. The recipient and the amount come from the promise             |
| `release`                                                            | family           | Closes a promise that was paid outside the contract                               |
| `expire`                                                             | nobody           | Closes a promise after the time to prove a refusal has ended                      |
| `check_row`                                                          | nobody           | Only reads. **Simulate it: as a transaction it publishes the application number** |
| `get_promise`, `get_list`, `get_school`, `get_reserve`, `get_config` | nobody           | Only read                                                                         |

The agent fills the reserve with a plain token transfer to the contract. The reserve is the token
balance of the contract, which `get_reserve` returns.

## States of a promise

`Signed` → the school has promised. `OwedToFamily` → the refusal is proven but the reserve was too
low. `OwedToAgent` → the family has its money and the school owes the agent. `Closed` → finished.

| Call               | No record  | Signed                                                  | OwedToFamily                                     | OwedToAgent                                       | Closed           |
| ------------------ | ---------- | ------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------- | ---------------- |
| `promise`          | → `Signed` | `AlreadyExists`                                         | `AlreadyExists`                                  | `AlreadyExists`                                   | `AlreadyExists`  |
| `settle`, refused  | `NotFound` | Family paid → `OwedToAgent`, or → `OwedToFamily`        | Family paid → `OwedToAgent`, or `NotEnoughMoney` | `AlreadySettled`                                  | `AlreadySettled` |
| `settle`, approved | `NotFound` | → `Closed`, no money moves                              | `AlreadySettled`                                 | `AlreadySettled`                                  | `AlreadySettled` |
| `pay`              | `NotFound` | Amount to the family → `Closed`                         | Amount to the family → `Closed`                  | Amount, and a late fee, to the reserve → `Closed` | `AlreadyClosed`  |
| `release`          | `NotFound` | → `Closed`                                              | → `Closed`                                       | `WrongState`                                      | `AlreadyClosed`  |
| `expire`           | `NotFound` | → `Closed` after the claim window, `TooEarly` before it | `WrongState`                                     | `WrongState`                                      | `AlreadyClosed`  |

`contracts/arrivalpay/src/test/table.rs` runs every cell of this table.

## Money rules

- A school's `open_total` rises with a promise and falls only when a promise closes, so an unpaid
  debt keeps its room taken.
- A refusal that finds too little money is recorded, and `settle` succeeds with `OwedToFamily`.
  Repeating the call pays once there is enough. When several families wait, the one whose call
  comes first is paid; the other debts stay recorded in full.
- Money for recorded refusals cannot be withdrawn: after a withdrawal the reserve must still cover
  all promises in `OwedToFamily`.
- If those debts together would be too large for the number type (`i128`), `settle` fails with
  `NotEnoughMoney` and records nothing. No real amount comes near this.
- The late fee is `amount × late_fee_bps / 10,000`, rounded down. It applies from the second after
  `late_grace` ends, and only to money that the agent has advanced.
- The signature for a repayment covers the exact sum. If the late fee begins between the signature and
  the ledger, the call fails, no money moves, and it can be signed again.
- If a token transfer fails, for example because the family has no trustline, the whole call is
  undone.

## Times

All times are unix seconds and fixed at deployment.

| Setting                | Standard      | Rule                                                               |
| ---------------------- | ------------- | ------------------------------------------------------------------ |
| `term_min`, `term_max` | 270, 365 days | A promise must end within this time from its signature             |
| `claim_window`         | 30 days       | A refusal can be proven until this long after the end of the term  |
| `late_grace`           | 7 days        | Repaying the agent has no fee until then                           |
| `late_fee_bps`         | 100 (1 %)     | At most 1,000                                                      |
| `withdraw_notice`      | 21 days       | Wait between announcing and withdrawing                            |
| `withdraw_window`      | 7 days        | An announcement can be used for this long after the wait           |
| `max_list_period`      | 14 days       | Longest period of one list. Must be shorter than `withdraw_notice` |

A list must start after the promise was signed, and it may end at most one day from now. An
announcement is used up by one withdrawal, whatever its amount. A new announcement replaces the old
one and starts the wait again.

No call returns the announcement. `readPendingWithdrawal` in `packages/stellar` reads it from the
contract instance, so a family can see that money may leave the reserve.

## Errors

The codes start above 100 because the token contract uses low codes, such as 13 for a missing
trustline.

| Code | Name               | Meaning                                                                    |
| ---- | ------------------ | -------------------------------------------------------------------------- |
| 101  | `AlreadyExists`    | The school already has a promise under this code                           |
| 102  | `NotFound`         | There is no such promise or list                                           |
| 103  | `InvalidConfig`    | The contract cannot be deployed with these checkers, times or fee          |
| 104  | `InvalidTerms`     | The amount, the end of the term, an address or the limit is not allowed    |
| 105  | `LimitExceeded`    | The promise does not fit under the school's limit, which is zero until set |
| 106  | `NotChecker`       | The address is not one of the three checkers                               |
| 107  | `InvalidList`      | The period is reversed, too long or too far in the future                  |
| 108  | `ListNotConfirmed` | Fewer than two checkers confirmed the list                                 |
| 109  | `WrongSource`      | The list comes from another visa office than the promise names             |
| 110  | `OldList`          | The list does not start after the promise was signed                       |
| 111  | `InvalidProof`     | The number, salt, result or proof does not match                           |
| 112  | `Expired`          | The time to prove a refusal has ended                                      |
| 113  | `TooEarly`         | The waiting time is not over                                               |
| 114  | `TooLate`          | The announcement is no longer valid                                        |
| 115  | `AlreadySettled`   | The decision is already recorded                                           |
| 116  | `AlreadyClosed`    | The promise is closed                                                      |
| 117  | `WrongState`       | The promise is in a state that does not allow this call                    |
| 118  | `NotEnoughMoney`   | The reserve is too low                                                     |
| 119  | `WrongAmount`      | The amount is not the promised one, not above zero, or more than announced |
| 120  | `NotAnnounced`     | There is no announcement to use                                            |

A missing or wrong signature is refused by the network itself and has no code here.

## Events

`LimitSet`, `PromiseSigned`, `ListConfirmed`, `RefusalRecorded`, `FamilyPaid`, `AgentRepaid`,
`PromiseClosed`, `WithdrawalAnnounced`, `Withdrawn`. Neither events nor storage hold an application
number or its salt. The arguments of `settle` do, so the number is public once a decision is proven.

## Keeping the contract stored

Stellar charges rent for stored data and archives it when the rent runs out, after at most 180
days. A promise can live longer than that. An archived record is not lost: the next call that needs
it restores it and pays for that.

Every write extends the contract instance and the records it touches. Only the deployment extends
the code, because its rent is by far the largest part: on Testnet, creating the first contract cost
40.3 XLM, and a second one from the same Wasm 0.19 XLM.

**Renew the code, the instance and every open promise at least every 150 days.** Nothing does this
on its own; it is up to whoever deployed the contract. Anyone can run these commands, and they
change nothing except how long the data stays stored:

```sh
# The code. Do this once per Wasm, whatever the number of contracts that use it.
stellar contract extend --wasm-hash <WASM_HASH> --ledgers-to-extend 3110399 \
  --network testnet --source-account <ACCOUNT>

# The instance: setup, waiting debts and the announced withdrawal.
stellar contract extend --id <CONTRACT_ID> --ledgers-to-extend 3110399 \
  --network testnet --source-account <ACCOUNT>

# One promise.
KEY=$(echo '{"vec":[{"symbol":"Promise"},{"address":"<SCHOOL>"},{"bytes":"<CODE>"}]}' |
  stellar xdr encode --type ScVal)
stellar contract extend --id <CONTRACT_ID> --key-xdr "$KEY" --ledgers-to-extend 3110399 \
  --network testnet --source-account <ACCOUNT>
```

The other records use the same command with the keys
`{"vec":[{"symbol":"School"},{"address":"<SCHOOL>"}]}` and
`{"vec":[{"symbol":"List"},{"bytes":"<LIST_ID>"}]}`.

The contract in `config/deployments.testnet.json` was deployed on 27 December 2026. Its code, its
instance and its list stay stored until about 25 June 2027 without a renewal. `setup:testnet` prints
these days; they are estimates, because a ledger does not always take five seconds.
