# ArrivalPay v2

Requires Node 24+, Rust through rustup and Stellar CLI 30.0.1.

```sh
npm ci
npm run check          # format, lint, types, TypeScript tests
npm run scan:secrets
cargo test             # contract tests
stellar contract build # contract Wasm
```
