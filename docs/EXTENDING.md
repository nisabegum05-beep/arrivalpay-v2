# Extending ArrivalPay

Five recipes. Each one names the files to change and the test to write first. Before a commit,
`npm run check`, `cargo test --locked` and `npm run scan:secrets` must pass.

Recipes 1, 2 and 3 were carried out from the failing to the passing test in a separate copy of the
repository on 27 December 2026 and then undone: a made-up country with its own file format, a payment for
books and a call that reads whether a promise is open. The made-up country and a new city then ran on
Testnet too, with the contract code unchanged. The transactions are in [FACTS.md](FACTS.md#what-it-is).

## 1. A new country or visa office

It must publish its decisions with application numbers. A number here has up to 32 capital letters and
digits; the reader leaves out anything else, such as a hyphen. Another office with the same kind of file
needs only step 1.

| Step | File                                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `config/sources/<id>.json`: the settings of the office. `ie-ankara.json` is an example for files, `cz-losangeles.json` for web pages  |
| 2    | `packages/core/src/sources/readers/<name>.ts`: turns a file into rows. It must stop at a row that it cannot read, never skip it       |
| 3    | `packages/core/src/sources/readers/index.ts`: the name of the reader, in `LIST_READERS` for files and in `PAGE_READERS` for web pages |

- **Test:** `packages/core/src/sources/readers/<name>.test.ts`, with a made-up file that has the
  structure of the real one. Real lists and real numbers never go into the repository. Cover a good
  file, a row that cannot be read, and the same number with two results. `ireland-pdf.test.ts` and
  `page-list.test.ts` are examples.
- `scripts/lib/visa-sources.test.ts` reads every settings file by itself. It also fails if shared code
  names the country.
- `movesMoney` stays `false` for a real office. A made-up office with `true` must be added to the
  expected names in that test.
- **An office ahead of UTC needs a time zone setting, which does not exist yet.** The days of a list are
  read as UTC days in `packages/core/src/sources/period.ts`, but the day of such an office starts
  earlier. Without the setting the contract can accept a decision that was made some hours before the
  school signed the promise: at most as many hours as the office is ahead of UTC. Add the setting, with
  its test first, before a list of such an office moves money. The two Irish offices in `config/sources`
  are ahead of UTC too, and their lists move no money.
- Try the real list and compare the numbers of approvals and refusals with the published file:

```sh
npm run list:check -- --source <id> --file <path or address> --start <day> --end <day>
```

The contract does not change: it only sees the hash of the office id. With the standard times one list may
cover at most 14 days.

A new city or seller for the first days needs only an entry in `config/first-days.json`.

## 2. A new kind of payment

| Step | File                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------ |
| 1    | `packages/core/src/payment-request/kinds.ts`: one line with the id and the label                 |
| 2    | `config/first-days.json`: a seller that uses the kind, if the examples should show it (optional) |

- **Test:** in `packages/core/src/payment-request/request.test.ts`, make a request of the new kind, read
  it back from its link and expect the label in `previewRequest`. Before step 1 it fails with "This
  kind of payment is not known."
- Never rename the id of a kind and never change what `requestHash` covers. Earlier payments are found
  by that hash.

## 3. A new call of the contract

| Step | File                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | `contracts/arrivalpay/src/lib.rs`: the public call and who may use it. The rule itself goes into the module it belongs to, such as `promises.rs` |
| 2    | `packages/stellar/src/refund/client.ts` for a call that changes something, `reads.ts` for one that only reads                                    |
| 3    | `docs/CONTRACT.md`: the permission, the states and the errors                                                                                    |

- **Tests:** one in `contracts/arrivalpay/src/test`, with a real signature and without
  `mock_all_auths`. A call that changes a promise also gets its row in `table.rs`, which tries every
  call in every state. For TypeScript, one line in the table of `client.test.ts` or a test in
  `reads.test.ts`.
- **Then deploy again.** A contract cannot be upgraded, so existing contracts never get the new call.
  `stellar contract build --locked` builds the Wasm, and `npm run setup:testnet` uploads it, deploys a
  new lasting contract and writes the new Wasm hash to `config/deployments.testnet.json`. The demo
  deploys its contracts from that hash.

## 4. A new screen

A screen calls functions of the two packages and has no rules of its own. [FACTS.md](FACTS.md#for-the-interface)
lists all of them with their inputs, results and error sentences.

| Screen                                 | Functions, in this order                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| School: make a promise                 | `createRefundFile` → `refundFileText` (the family saves it) → `RefundClient.signPromise`       |
| Family: check the file on the same day | `parseRefundFile` → `checkFileOnChain`, `readReserve`, `readPendingWithdrawal`                 |
| Family: prove a decision               | `parseRefundFile` → `readVisaList` → `readConfirmations` → `resultFor` → `RefundClient.settle` |
| School: repay                          | `readPromise` → `RefundClient.pay`                                                             |
| Checker: confirm a list                | `readVisaList`, show the counts → `RefundClient.confirmList`                                   |
| Agent                                  | `setLimit`, `deposit`, `announceWithdraw`, `withdraw`                                          |
| Seller or student: ask for money       | `createRequest` → `requestLink`, later `findPayment`                                           |
| Anyone: pay a link                     | `readRequest` → `previewRequest`, show all of it → `payRequest`                                |
| Anyone: get the asset                  | `prepareTrustline` with `SigningSession.send`, then `quoteSwap` → `swapXlm`                    |

**Keep the open transaction.** If a page is closed while a result is unknown, the screen must know that
transaction when it opens again. The function that signs gets its hash and end time before anything is
sent, so save them there. `apps/web/src/demo/storage.ts` does it for the website.

```ts
import {
  invocationStatus,
  RefundClient,
  type SentTransaction,
  type Signer,
} from "@arrivalpay/stellar";

const KEY = `open-transaction:${address}`;
const signer: Signer = {
  address,
  sign: async (prepared) => {
    const signed = await wallet.sign(prepared.xdr); // your wallet; returns the signed XDR
    const { hash, expiresAt } = prepared;
    localStorage.setItem(KEY, JSON.stringify({ hash, expiresAt }));
    return signed;
  },
};

// When the page opens: look up the earlier transaction before anything new is offered.
const saved = localStorage.getItem(KEY);
const open = saved ? (JSON.parse(saved) as SentTransaction) : undefined;
const earlier = open && (await invocationStatus(open.hash, open.expiresAt));
if (earlier && earlier.state !== "pending") localStorage.removeItem(KEY);
const client = new RefundClient(
  contractId,
  signer,
  earlier?.state === "pending" ? open : undefined,
);
```

After each call, remove the entry once its `state` is `confirmed` or `failed`. If the lookup itself
fails, keep the entry and pass `open` on: the session then refuses a new transaction until it knows the
result.

- Use one session for each account. `client.session` also sends payments and swaps.
- Never put the refund file into a link, a log or a request to a server. It holds the application
  number and the salt.
- Show the name in a payment request together with the full address, and never as checked.
- Show `NotListed` as "no decision yet" and `unchecked` as "could not be checked". Neither is a no.

**Test:** `scripts/browser-build.test.ts` builds the packages for a browser and runs them there. Add the
functions that the screen uses. The rules themselves are already tested in the packages.

## 5. A new error sentence

For an error of the contract:

| Step | File                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------ |
| 1    | `contracts/arrivalpay/src/errors.rs`: the name and the next free number. Existing numbers never change             |
| 2    | `packages/stellar/src/errors/contract-error.ts`: the name in `SorobanErrorCode`, the sentence in `CONTRACT_ERRORS` |
| 3    | `docs/CONTRACT.md` and `docs/FACTS.md`: the tables of errors                                                       |

- **Test:** `scripts/contract-errors.test.ts` reads the numbers from `errors.rs`. It fails after step 1
  until step 2 has a sentence, and it needs no change. Add a contract test that reaches the error.

For an error that is found before the contract is called, add a code to `SorobanErrorCode` or to
`StellarErrorCode` in `stellar-error.ts` and throw it where the check is. Test the sentence next to that
check.

A sentence says what happened and what the reader can do next. It never repeats an application number, a
salt or the text of a server.
