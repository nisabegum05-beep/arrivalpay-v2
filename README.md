# ArrivalPay v2

Families pay a school before they know if the visa will be approved. If it is refused, many don't know
what they will get back, or when. One student reported a refusal to a school in Ireland in June 2025. By
April 2026, the €2,810 refund still hadn't arrived
([RTÉ, 22 April 2026](https://www.rte.ie/news/2026/0422/1569450-english-language-schools)).

With ArrivalPay, the school signs its refund promise up front. If the visa is refused, the family is paid
from money the education agency keeps ready, as long as it covers the refund. The school then owes the
agency.

We start with refused visas. Our goal is to make money safer for students moving abroad for language
school, high school or university, from the first payment to their first days in a new city.
See [what works today and what is next](docs/FACTS.md#product-story). Ireland and Czechia are two examples.

The demo needs only Node 24+ and an internet connection. It makes its own test accounts, keeps
their keys in memory and uses made-up people, lists and test money.

```sh
npm ci
npm run web                     # the website on this computer: http://localhost:5173
npm run demo                    # refunds and first payments on Stellar Testnet, about two minutes
npm run check:onchain           # one row of a real list, checked against the contract (example: Ireland)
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
