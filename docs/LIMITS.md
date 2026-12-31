# What to rely on, and what to know

Each point first says what holds, and then where it ends. Everything runs on Stellar Testnet with test money. The agency is called the agent in the code, and its ready money the reserve.

## What protects the family

- **A proven refusal is never forgotten.** If the ready money covers it, the family is paid at once and in full. If
  not, the full debt stays on record, and the family can collect it once the agency adds funds. The ready money is one
  sum for all families of a contract, and when several wait, the one whose call comes first is paid first.
- **Money for a proven refusal cannot be withdrawn.** For anything else the agency must announce a withdrawal 21 days
  before, with the standard times, and everyone can see it (`readPendingWithdrawal`). An agency that announces again
  and again can take that other money out in 7 of every 28 days, also in the week when a refusal is published but not
  yet proven.
- **The 21 days only cover a withdrawal.** The contract does not know who is behind a school. An agency that also
  controls a school can sign a promise to an account of its own. If that application is refused, the refund takes
  ready money without the notice, also while another family waits.
- **One checker alone cannot move money.** Two of three must confirm the same list, and anyone can compare it with the
  published file. If two of them confirm a wrong list together, money goes to the wrong place, and the contract cannot
  take it back.
- **The refund goes only to the account in the promise.** Nobody can redirect it, and so nobody can change it later: a
  family that loses the key of that account loses access to the refund. The account must keep its trustline open. If
  it does not, the payment fails and can be repeated once the account is ready. Until then the refusal is not
  on record, so the agency can still withdraw that money after its notice. With the standard times, a refusal can be
  proven until 30 days after the end of the promise. A list that starts in those 30 days still counts, so a refusal
  in it is paid too.
- **Anyone can prove a refusal, not only the family.** It takes the refund file, because the contract keeps no copy.
- **A missing application is never read as a refusal.** If it is not in a list, it has no decision.
- **The first answer proven counts.** If two lists give different answers for one application, the later proof
  changes nothing.
- **A promise counts from the day it is signed.** A list only counts if it starts after the signature, so a school
  should sign before the period of that list begins.

## What protects the agency

- **The agency knows in advance the most it can lose with one school.** It sets a limit for each, and an unpaid debt
  keeps using it up. Collecting the money is a matter between the two: the contract cannot make a school pay.
- **A school can only use up its own limit.** Within it, the contract does not check who an application belongs to. A
  school can sign several promises for one application, and one refusal pays all of them. Another school with a limit
  can also sign the same code for an account of its own, and the proof that pays the first family then pays that
  account too.
- **A school that pays by bank transfer should have the family close the promise** with `release`. The contract does
  not see the bank, and until then a refusal can still be proven.

## What to know before using it

**Lists**

- **Real lists are read and checked. Test money moves with made-up lists and with a copy of a real one.** Ireland and Czechia are two examples.
  The refund needs a visa office that publishes its decisions, and a reader for its files.
- **[GitHub's record](FACTS.md#the-list-on-githubs-machine) shows that its machine downloaded this file from the
  official address and got the same fingerprint.** It was made after the two confirmations. The visa office did not
  sign it.
- **A list needs days.** With the standard times it may cover at most 14, so an office that publishes once a month
  needs a contract with other times. The list of the Czech consulate in Los Angeles holds all decisions so far without
  their days. It can be checked, but it could not move money, because nobody can tell whether a decision came before
  or after a promise.
- **A changed file stops the reader instead of being guessed at.** It works again once the reader is adapted.

**Privacy**

- **Before a decision is proven, the contract holds only a hash with a random salt.** With the proof the application
  number becomes public, because it is part of the transaction.
- **A short number can be found from its hash by trying all of them.** This concerns the root of a list with a single
  row, and the neighbouring row in a proof. The official lists are public anyway.

**First days**

- **Pressing Pay twice makes one payment.** The search looks for the hash of the request in the memo. Two devices or
  two tabs that pay at the same moment do not see each other, so the request can then be paid twice. The same is true
  while a wallet waits for the signature.
- **A payment whose result is unknown is never sent again on a guess.** The page must remember it (`unresolved`). If
  the page is closed without that, the payment can still arrive for up to three minutes, and the request could be paid
  twice.
- **The full address is what counts.** The name in a request is written by whoever made it. Nobody has checked it, and
  the link is not signed. A payment made by hand without the memo is not found.
- **`sendToStudent` is a new payment every time.** Only a request has the protection against paying twice.

**Running it**

- **Accounts with one key can sign, and Varial can be connected** in the browser of a computer. A visitor signed with it
  on Testnet: room for the test dollar, a refund of 25, and 15 to the student. On a phone the website runs with test
  accounts. Accounts that need several signatures are not supported.
- **Without a wallet, throwaway keys sign.** The commands keep them in memory, and the website in the visitor's tab.
  They disappear with it, and so do the demo and its payment links.
- **The check of a refund file compares it with the contract named in it.** A family has to know the right address,
  because the check does not say whether that contract is ArrivalPay.
- **Stored data must be renewed at least every 150 days** by whoever deployed the contract, because Stellar archives it
  after at most 180. There is no service that does it. An archived record is not lost and can be restored.
- **After a Testnet reset, `npm run setup:testnet` makes a new lasting contract.** The reset deletes everything.

## What comes next

- **Real money.** The currency is chosen when a contract is set up, and each contract has one. It was tried with our own
  test dollar and with Circle's test USDC. No real money has moved.
- **Local money in and out.** XLM can already be changed into the test dollar, on Testnet at a made-up rate. A bank
  account or a card, for example in Turkish lira, cannot be connected yet.
- **The school fee itself, also in instalments.** Today it is paid outside ArrivalPay, and only the promise to refund it
  is here.
- **An independent security audit.** There has been none yet, and it comes before real money.
