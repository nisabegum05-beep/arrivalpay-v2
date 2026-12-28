# Limits

What ArrivalPay does not do, and what a student, a family, a school or an agent should know before
using it. Everything here runs on Stellar Testnet with test money.

## The refund

- **Payment on the same day depends on the money that is ready.** The reserve is one sum for all
  families of a contract. If it is too low, the refusal is recorded and the family waits.
- **When several families wait, the one whose call comes first is paid first.** The debts to the others
  stay recorded in full.
- **The agent can take money out of the reserve**, but must announce it 21 days before with the standard
  times. Money for refusals that are already proven stays. `readPendingWithdrawal` shows an
  announcement.
- **An agent can keep an announcement ready.** By announcing again each time one runs out, it can take
  money out without further waiting in 7 of every 28 days with the standard times, even in the week
  when a refusal is published but not yet proven.
- **The contract cannot make a school pay the agent.** It records the debt and keeps the room under the
  school's limit taken. Collecting the money is a matter between the two.
- **Two of the three checkers decide what counts as the list.** If two of them confirm a wrong list,
  money goes to the wrong place, and the contract cannot take it back. Anyone can compare a confirmed
  list with the published file.
- **A decision from the list period in which the school signed cannot be used.** A list only counts if
  it starts after the signature. So a school should sign before the application is decided.
- **A school that pays by bank transfer can end up paying twice.** The contract does not see the bank.
  The family has to close the promise with `release`; until then a refusal can still be proven.
- **The refund goes to the account in the promise.** It cannot be changed later. A family that loses
  the key of that account loses access to the refund. The account must also keep its trustline open;
  without it the payment fails and can be repeated later.
- **The refund file is needed to prove a decision.** The contract keeps no copy of it.
- **A code is not tied to one school.** If another school with a limit from the same agent signs the
  same code for an account of its own, the proof that pays the first family also pays that account, up
  to the limit of that school.
- **One application can stand behind several promises.** The contract does not check who an application
  belongs to. A school can sign several promises for the same application, and one refusal pays all of
  them, up to the limit of that school.
- **The check of a refund file trusts the contract named in the file.** It does not check that this is
  the ArrivalPay contract, so a family has to know the right address.

## Money and currency

- **Everyone uses the same test dollar.** The family, the student, the schools and the sellers pay and
  receive TESTUSD, so the currency does not change when the country changes. A contract has one
  currency, which is chosen when it is deployed.
- **Local money is not connected.** There is no way to load money from a bank account or a card, for
  example in Turkish lira, and none to withdraw it. The only exchange is from XLM into the test dollar.
- **The school fee itself is paid outside ArrivalPay.** Only the promise to refund it is here.
  Paying a fee in instalments is not built.

## Privacy

- **The application number is public once a decision is proven**, because it is part of the
  transaction. Before that, the contract only holds a hash with a random salt.
- **A short number can be found from its hash by trying all of them.** This concerns the root of a list
  with a single row, and the neighbouring row in a proof. The official lists are public anyway.

## Decision lists

- **The refund needs a visa office that publishes its decisions**, and a reader for its files. Ireland
  and Czechia are two examples. Another country has to be added first.
- **One list may cover at most 14 days** with the standard times. An office that publishes only once a
  month would need a contract with other times.
- **An application that is not in a list has no decision.** It is not a refusal.
- **Real lists move no money here.** The lists of real visa offices are only checked; test money moves
  with made-up lists. The list of the Czech consulate in Los Angeles could not move money in any case:
  it holds all decisions so far without their days, so nobody can tell whether a decision came before
  or after a promise.
- **If an office changes the form of its files, reading stops** until the reader is adapted.

## Payments of the first days

- **One request can be paid twice from two devices at the same moment.** Each looks for an earlier
  payment before it signs, but neither sees the other before its payment is on the chain. The same is
  true for two browser tabs, and while a wallet waits for the signature.
- **An open payment must be remembered.** If a page is closed while a result is still unknown and
  `unresolved` was not saved, the next page does not know about that payment. It can still arrive for up
  to three minutes, and the request could then be paid twice.
- **A payment made by hand without the memo is not found.** The search looks for the hash of the
  request in the memo. The seller would see the money but not which request it belongs to.
- **The name in a request is written by whoever made it.** Nobody has checked it, and the link is not
  signed. The full address is what counts.
- **`sendToStudent` is a new payment every time.** Only a request has the protection against paying
  twice.
- **The rate of a swap comes from the offers on the network.** On Testnet there is no real market; the
  demo makes its own offer at a made-up rate.

## Running it

- **Stored data has to be renewed.** Stellar archives it after at most 180 days. Renewing the code, the
  contract and every open promise at least every 150 days is up to whoever deployed the contract. There
  is no service that does it. An archived record is not lost, but it has to be restored first.
- **A Testnet reset deletes everything.** `npm run setup:testnet` makes a new lasting contract.
- **Only ordinary accounts with one key can sign.** Accounts that need several signatures are not
  supported.
- **Varial is the only wallet that can be connected.** It is an extension for the browser of a computer.
  With it, a visitor signed for the family on Testnet: room for the test dollar, a refund of 25, and 15 to
  the student. On a phone the website runs with test accounts.
- **Without a wallet, throwaway keys sign.** The commands keep them in memory, and the website in the
  visitor's tab. They disappear when the tab is closed, and the demo with them.
- **A payment link of the website works only in the tab of its demo.** The accounts that can pay it are
  only there.
- **There has been no independent security audit.**
