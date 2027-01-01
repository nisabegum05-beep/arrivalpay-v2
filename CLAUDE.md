# ArrivalPay

Families pay a school before they know if the visa will be approved. With ArrivalPay, the school signs its
refund promise up front. If the visa is refused, the family is paid from money the education agency keeps
ready, as long as it covers the refund. The school then owes the agency.

The ready money is in a Soroban contract. After the decision, plain Stellar payments continue the story: a
new application, or the first payments in a new city. The TypeScript modules use both, and the website uses
the modules. Everything runs on Stellar Testnet.

## Commands

| Command                                                                                  | What it does                                                                                                          |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                                                                 | Install the exact locked dependencies                                                                                 |
| `npm run check`                                                                          | Format, lint, types and TypeScript tests                                                                              |
| `npm run format`                                                                         | Rewrite files in the project format                                                                                   |
| `npm run list:check -- --source <id> --file <path or address> --start <day> --end <day>` | Check an official list without showing any number                                                                     |
| `npm run demo`                                                                           | Run the refund examples, the first days and a swap on Testnet. Needs no `.env`, key or Rust                           |
| `npm run check:onchain`                                                                  | Check a row of a real list on chain, without showing it (example: Ireland)                                            |
| `npm run replay:testnet`                                                                 | Pay a refund on Testnet with a copy of a real list: new numbers and dates, same decisions (example: Ireland)          |
| `npm run list:witness`                                                                   | Download the official list again and compare it with the confirmed one, without showing any number (example: Ireland) |
| `npm run verify:evidence`                                                                | Ask Stellar about every transaction that the README links to. Sends nothing                                           |
| `npm run web`                                                                            | Start the website on this computer: http://localhost:5173                                                             |
| `npm run web:build`                                                                      | Build the website into `apps/web/dist`                                                                                |
| `npm run setup:testnet`                                                                  | Upload the Wasm and deploy the lasting contract. Writes `config/deployments.testnet.json`                             |
| `npm run list:check -- --source cz-losangeles`                                           | Check a cumulative list on web pages (example: Czechia). Takes 40 seconds                                             |
| `npm run scan:secrets`                                                                   | Fail if a staged or working file holds a secret key                                                                   |
| `cargo fmt --check`                                                                      | Rust format                                                                                                           |
| `cargo clippy --locked --all-targets -- -D warnings`                                     | Rust lint                                                                                                             |
| `cargo test --locked`                                                                    | Contract tests                                                                                                        |
| `stellar contract build --locked`                                                        | Build the contract to Wasm                                                                                            |

Before each commit `npm run check`, `cargo test --locked` and `npm run scan:secrets` must pass.

### Tools

- Node 24 or newer. It runs the `.ts` files directly, so relative imports end in `.ts` and there
  are no enums or parameter properties.
- `cargo` must come from rustup, which reads the pinned version in `rust-toolchain.toml`. With
  Homebrew: `export PATH="/opt/homebrew/opt/rustup/bin:$PATH"`.
- `--locked` keeps cargo from changing `Cargo.lock`, which holds the soroban-sdk helper crates at
  30.0.0 to match the SDK.
- Stellar CLI 30.0.1. The SDK refuses to build Wasm with an older CLI or with plain `cargo build`.
- `overrides` in `package.json` holds axios at 1.22.0. Stellar SDK 17.4.0 asks for exactly 1.20.0, which
  has two known problems. Our code never loads axios, because the SDK uses `fetch`, but it is installed
  with the SDK. Remove the override when the SDK brings 1.22.0 or newer.
- `overrides` also holds semver at 7.8.6 for `@stellar/varial-sdk` 7.0.0, the connection to the browser
  wallet. That package asks for exactly 7.8.4, which has a known problem. Remove it in the same way.

## Folders

| Folder                      | What belongs there                                                                |
| --------------------------- | --------------------------------------------------------------------------------- |
| `contracts/arrivalpay`      | The Soroban contract                                                              |
| `packages/core`             | Pure logic: no network, no Node API, runs in a browser                            |
| `packages/stellar`          | Everything that talks to the network. Runs in a browser                           |
| `packages/test-world`       | Made-up people, lists and test money on Testnet. The only package that makes keys |
| `apps/web`                  | The website, one folder for each page. Texts and motion, no money rules           |
| `scripts`                   | Thin commands. They call the packages, no business rules                          |
| `config/sources`            | One settings file for each visa office                                            |
| `config/made-up-lists.json` | The made-up application numbers of the demo and the website                       |
| `config/evidence.json`      | Every transaction of the README and what it did, for `verify:evidence`            |
| `config/site-evidence.json` | The same for the four transactions that only the website links to                 |
| `config/first-days.json`    | Example cities and demo merchants for the first payments                          |
| `test-vectors`              | Expected hashes that the Rust and TypeScript tests share                          |

## Import direction

`scripts` and `apps/web` → `packages/test-world` → `packages/stellar` → `packages/core`, never the other
way. `apps/web` never imports `scripts` or a Node module. Inside `packages/stellar`,
`refund` and `first-days` do not import each other; shared code belongs in `accounts` or `network`.
`core` may use only the
`@stellar/stellar-sdk/base` part of the SDK, which has no network clients. ESLint enforces this and `scripts/boundaries.test.ts` tests the rules.

`docs/CONTRACT.md` has the permissions, states and errors of the contract. Change it together with
the contract. `docs/ORIGIN.md` lists the files that come from the earlier ArrivalPAY project.
`docs/ARCHITECTURE.md` has the layers and the way of a refusal, `docs/EXTENDING.md` the recipes, and
`docs/LIMITS.md` what the product does not do. `docs/INTERVIEWS.md` has what agencies told us,
only with their permission and without the name of a person.

`README.md` is the presentation of the product. `docs/images` has its pictures, made from the drawings and the
screens of the website. `scripts/readme.test.ts` checks its links, commands and numbers.

`docs/FACTS.md` is the single source of numbers, links and function lists for the README and the website.
Every row has its evidence and its day. Never write an estimate as a measurement.

## Code rules

- Amounts are `bigint` in the smallest unit (1 = 10,000,000). No floating point for money.
- Comments explain why, not what. Numbers and durations have a name.
- Add a dependency only when it is used, with an exact version.
- Publish the website from a clean copy of a commit, never from the working folder: `vercel build --prod`, then
  `vercel deploy --prebuilt --prod`.
- `hashing.rs` and `packages/core/src/format/hashing.ts` must give the same bytes. If a shared
  vector does not match, fix the code and never the vector.
- Write the test first. Do not change an expected result to make a test pass.

- `core` and `stellar` run in a browser and never see a secret key: whoever signs is passed in as a
  `Signer`. `scripts/browser-build.test.ts` builds them for a browser and runs the result.
- Send contract calls through `SigningSession`. After any doubt it looks for the transaction on chain
  and sends nothing new until the result is known.
- A cumulative list has no days, so it never moves money and has no list id. Its hash is taken from the
  sorted rows as text, because the web pages themselves can change with every download.
- A payment request is paid only after a finished search for its hash on chain. `unchecked` never means
  "not paid". Never change what `requestHash` covers: earlier payments are found by it.
- The name in a payment request is what its maker wrote. Show it with the full address, never as checked.
- The demo calls the contract only through `RefundClient`. A step that is not confirmed, or a balance
  that is not the expected one, stops it with exit code 1.
- The website shows a result only after it is confirmed and read from the chain again. A state of a promise
  is one function with a test, such as `familyState`, and never a condition inside a component.
- On the screens of the family and the student there are no technical words. Proof is one click away.
- Motion ends in the same picture when the device asks for less motion. A button keeps its place and focus
  while it works.
- Only the clock of the chain decides whether a time limit has passed. The clock of the device may count
  seconds on the screen, but it offers no payment.
- A connected wallet signs for the family. `apps/web/src/wallet/varial.ts` checks the network and the
  account before every signature.
- The first page imports no Stellar code, so that it opens fast. The pages that need the network are loaded
  after it.
- `~/.arrivalpay-keys/` holds the keys of the lasting contracts. Nothing reads or prints it.
- Every error of the contract has a sentence in `packages/stellar/src/errors/contract-error.ts`.

## Privacy

These never go into the repository, logs, error messages or test output:

- secret keys and `.env` files
- the content of a refund file: its number and salt prove who the application belongs to. The raw
  text of a failed simulation repeats them, so it is never passed on
- official visa decision files or text taken from them
- real application numbers, or the leaf or proof of a real row: a short number is easy to
  recover from its hash

Official lists are only read from memory or from a path outside the repository. Tests and CI never
download them. The only exception is `.github/workflows/witness.yml`: started by hand, it reads one list in memory,
compares its hash, and stores and uploads nothing of the file. An application that is not in a list has no decision: never treat it as a refusal.

Errors name the position of a row, never its number. Tests use made-up numbers only.

## Scope and wording

- The product is the refund after a refused visa. Tell it in this order: the problem, the solution, where
  we are going. The exact words are in "Product story" in `docs/FACTS.md`. Do not make them wider.
- A payment to the family always comes with its condition: as long as the ready money covers it.
- The students move abroad for language school, high school or university. Longer lists of schools confuse.
- Ireland and Czechia are only examples. No title, text or command presents the product as made for one
  country: first say what happens, then name the country as an example, and show both.
- In the README, what is next stands only in "Where this goes next" and "Who pays", and what is an example only in
  "About this demo". Everything else in it works today and has its proof.
- About new countries say only: "Any country whose visa office publishes its decisions can be added." In the
  README it goes on: "Its lists need dates, and with the standard time limits each list may cover at most
  14 days." Never say that it works everywhere.
- The first days are where we are going, not a second product: after a refusal the next application, after
  an approval the first payments in the new city.
- Keep what works today apart from what is next. Local money in and out, school fees in instalments and
  new countries are next: today everyone uses the same test dollar. "Product story" in `docs/FACTS.md`
  has both, with the evidence.
- What is particular to a country lives in its settings file and its reader in
  `packages/core/src/sources/readers`. A test fails if other package code names a country or a city of
  `config/first-days.json`.
