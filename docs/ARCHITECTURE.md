# Architecture

Students cross borders for language schools, high schools and universities. ArrivalPay makes the money
side safer, starting with the hardest moment: a refused visa. It makes no difference between language
schools, high schools, private and public universities, and colleges.

It follows the student in two steps:

- **The refund after a refusal.** A school promises a family to refund a fee if the visa is refused. An
  agent keeps the money ready in a contract. When the refusal is proven from the official list, the
  contract pays the family, and the school then owes the amount to the agent. Ireland and Czechia are
  two examples. Any country whose visa office publishes its decisions can be added.
- **The first days.** They continue from there. After a refusal the family uses the refund to apply to
  another school. After an approval the student gets money from the family and makes the first payments
  in the new city. These are plain Stellar payments without a contract, and they don't depend on the
  country.

Everything runs on Stellar Testnet with one test currency. [FACTS.md](FACTS.md#product-story) keeps what
works today apart from what is next.

## Layers

| Layer                  | What it does                                                          | What it may use               |
| ---------------------- | --------------------------------------------------------------------- | ----------------------------- |
| `scripts`              | Commands: demo, setup, checks. No business rules                      | `packages/stellar` and `core` |
| `packages/stellar`     | Everything that talks to the network                                  | `packages/core`               |
| `packages/core`        | Amounts, hashes, lists, the refund file, payment requests. No network | Nothing of this repository    |
| `contracts/arrivalpay` | The rules for the refund money, on chain                              | Nothing of this repository    |

The direction is `scripts` → `packages/stellar` → `packages/core`, never back. Inside
`packages/stellar`, `refund` and `first-days` do not import each other, so that each can be changed
without breaking the other; what both need is in `accounts`, `network` and `errors`. ESLint enforces
this, and `scripts/boundaries.test.ts` tests the rules themselves.

Both packages run in a browser. They never see a secret key: whoever signs, such as a wallet, is
passed in as a function.

The contract and `packages/core` compute the same hashes separately, in
`contracts/arrivalpay/src/hashing.rs` and `packages/core/src/format/hashing.ts`. The files in
`test-vectors` hold the expected values, and both test suites read them.

## The way of a refusal

```mermaid
sequenceDiagram
    participant F as Family
    participant S as School
    participant A as Agent
    participant O as Visa office
    participant K as Checkers
    participant C as Contract

    A->>C: puts money into the reserve
    A->>C: set_limit: how much the school may promise
    S->>F: refund file, with a secret code
    S->>C: promise: amount, family, visa office, code
    F->>C: compares its file with the promise
    O-->>K: publishes the decision list
    K->>C: confirm_list, from two of three checkers
    F->>C: settle: the refund file and the row in the list (anyone may call it)
    C->>F: the full amount, from the reserve
    S->>C: pay: repays the agent
```

1. **The agent prepares.** It sends money to the contract and sets a limit for the school
   (`RefundClient.deposit`, `setLimit`).
2. **The school promises.** `createRefundFile` makes a file with the application number, a random
   salt and a code, which is the hash of both and of the visa office. `signPromise` first checks that
   the family's account can receive the money and then stores the promise under the code. The
   application number is not sent.
3. **The family keeps the file** and compares it with the chain on the same day (`checkFileOnChain`).
4. **The office publishes a list.** Each checker reads the file on its own computer with
   `readVisaList`. The reader named in the settings of the office turns the file into rows, and the
   rows become a Merkle root: one hash that stands for the whole list and lets a single row be proven
   later. `confirmList` sends the hash of the file, the root and the days. The list itself is never
   sent.
5. **Two confirmations make the list count.** They must be for exactly the same content.
6. **Anyone with the refund file proves the refusal.** `settle` sends the number, the salt and the
   proof of the row. The contract checks that two checkers confirmed the list, that it belongs to the
   right office, that it starts after the promise was signed, that number and salt give the code of
   the promise, and that the row is in the list. Then it pays the recorded family. The caller cannot
   choose who is paid or how much.
7. **The school repays the agent** with `pay`, without a fee for seven days and with 1 % after that.

If the reserve is too low, step 6 records the refusal and pays nobody. The same call pays later, once
there is enough money. If the visa is approved, the same proof closes the promise. An application that
is not in a list has no decision and is never treated as a refusal. [CONTRACT.md](CONTRACT.md) has
every state, permission and error.

## How a transaction is sent

Every transaction goes through `SigningSession`, one at a time for each account:

1. Look up the result of an earlier transaction, if it is still unknown.
2. Ask the server whether this is Stellar Testnet. If not, nothing is signed.
3. Prepare. A contract call is simulated, so that a call that would fail stops here with a sentence.
4. Hand it over for the signature and check that exactly this transaction came back.
5. Send it and wait for the result.

If the connection is lost after that, the result is `pending`, and the session sends nothing new until
the chain has given an answer.

A payment request adds one check before the signature: `payRequest` searches the payments of the
recipient for the hash of the request. If the search cannot be finished, nothing is paid.

## Two kinds of decision lists

| `listType`   | What the office publishes                         | What it can do here                         |
| ------------ | ------------------------------------------------- | ------------------------------------------- |
| `period`     | One file for some days, such as a weekly PDF      | It can be confirmed and prove a decision    |
| `cumulative` | Web pages with all decisions so far, without days | Only the check whether a row is in the list |

Nobody can tell from a cumulative list whether a decision came before or after a promise. So
`readPageList` returns no list id, and there is nothing that a checker could confirm. Its hash,
`textSha256`, is not the hash of the web pages, because their menus change while the decisions stay
the same. It is the SHA-256 of the sorted rows as text, one line for each row:

```text
<application number> <Approved or Refused>\n
```

The real offices in `config/sources` have `movesMoney: false`: their lists are checked, but no promise
can be made for them. Only the two made-up offices of the demo move test money.
