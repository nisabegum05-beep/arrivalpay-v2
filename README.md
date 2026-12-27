# ArrivalPay v2

Requires Node 24+, Rust through rustup and Stellar CLI 30.0.1.

```sh
npm ci
npm run check                   # format, lint, types, TypeScript tests
npm run scan:secrets
npm run list:check              # check an official visa decision list
cargo test --locked             # contract tests
stellar contract build --locked # contract Wasm
```
