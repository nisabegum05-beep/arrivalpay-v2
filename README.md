# ArrivalPay v2

The demo needs only Node 24+ and an internet connection. It makes its own test accounts, keeps
their keys in memory and uses made-up people, lists and test money.

```sh
npm ci
npm run demo                    # refunds and first payments on Stellar Testnet, about two minutes
npm run check:ankara            # one row of a real list, checked against the contract (example: Ireland)
npm run list:check -- --source cz-losangeles   # a real list on three web pages (example: Czechia)
```

For work on the code, also install Rust through rustup and Stellar CLI 30.0.1:

```sh
npm run check                   # format, lint, types, TypeScript tests
npm run scan:secrets
npm run list:check              # check an official visa decision list
cargo test --locked             # contract tests
stellar contract build --locked # contract Wasm
npm run setup:testnet           # after a Testnet reset: new lasting contract
```

`config/deployments.testnet.json` holds the public addresses of the lasting contract. The keys that
`setup:testnet` makes are saved outside the repository, in `~/.arrivalpay-keys/`.
