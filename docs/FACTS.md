# Facts

The single source for the website and the README. Every row has its evidence and the day on which it was
checked or measured. Times of day are UTC. Everything runs on Stellar Testnet with test money.

## What it is

| Fact                                                                                                                                 | Evidence                                                                                                                                        | Checked     |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| It is for every school that takes a fee before the visa: high schools, private and state universities, colleges and language schools | The contract knows a school only by its address: `contracts/arrivalpay/src/types.rs`                                                            | 27 Dec 2026 |
| A school promises a refund. A proven refusal pays the family the full promised amount from money that an agent keeps ready           | Examples 1 and 3 of the demo, `contracts/arrivalpay/src/test/settling.rs`                                                                       | 27 Dec 2026 |
| The school then owes this amount to the agent: seven days without a fee, then 1 %                                                    | Examples 1 and 4 of the demo, `contracts/arrivalpay/src/test/payments.rs`. The seven days are in `STANDARD_TIMES`                               | 27 Dec 2026 |
| Two of three checkers must confirm the official list                                                                                 | Example 1 of the demo, `contracts/arrivalpay/src/test/evidence.rs`                                                                              | 27 Dec 2026 |
| Ireland and Czechia are two examples. A country can be added if its visa offices publish their decisions                             | A made-up third country was added in a copy with the recipe in [EXTENDING.md](EXTENDING.md): a settings file, a reader and its name in one list | 27 Dec 2026 |
| The contract and the shared code name no country                                                                                     | `scripts/lib/visa-sources.test.ts`                                                                                                              | 27 Dec 2026 |
| First days are payment links, money from the family to the student and a swap from XLM. They use no contract and no visa list        | The demo, `scripts/boundaries.test.ts`                                                                                                          | 27 Dec 2026 |

What it does not do is in [LIMITS.md](LIMITS.md).

## Commands

The first five need only Node 24 or newer and Git. The README names the tools for the others.

| Command                                              | What it shows                                                                       | Result                                      | Measured    |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------- | ----------- |
| `npm run demo`                                       | Four refund examples, first days and a swap                                         | `RESULT: every example ended as it should.` | 27 Dec 2026 |
| `npm run list:check -- --source <id> …`              | An official list, without showing a number                                          | See [Official lists](#official-lists)       | 27 Dec 2026 |
| `npm run check:ankara`                               | One row of the list in the lasting contract, checked on chain without publishing it | `row: yes / changed row: no`                | 27 Dec 2026 |
| `npm run check`                                      | Format, lint, types and the TypeScript tests                                        | 415 tests passed                            | 27 Dec 2026 |
| `npm run scan:secrets`                               | Looks for secret keys in the files                                                  | `No secret keys found.`                     | 27 Dec 2026 |
| `cargo test --locked`                                | The tests of the contract                                                           | 93 tests passed                             | 27 Dec 2026 |
| `cargo clippy --locked --all-targets -- -D warnings` | Rust lint                                                                           | No warning                                  | 27 Dec 2026 |
| `stellar contract build --locked`                    | The Wasm of the contract                                                            | 26,554 bytes with the hash below            | 27 Dec 2026 |
| `npm run setup:testnet`                              | Uploads the code and deploys a new lasting contract                                 | Writes `config/deployments.testnet.json`    | 27 Dec 2026 |

The checks also run on GitHub for every push: `.github/workflows/ci.yml`.

## The lasting contract

The demo deploys four contracts of its own. This one stays, so that a row of a real list can be checked
at any time.

| Fact                                                                                                                                                            | Evidence                                                                                                                                                                                                                                                    | Measured    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Contract `CD3HZ2JZD3H5X6GAFTEWMTNZXC6DHJPEOEHJUYME5KYWFQFI5MT3CSDM`, with the standard times                                                                    | [Deployment](https://stellar.expert/explorer/testnet/tx/30d6828be723ae65dca2464ecc45fefc72dd840cba09c3d19ec23295a2633645)                                                                                                                                   | 27 Dec 2026 |
| Hash of its Wasm `cd4593022f66ca9fb41384a791c6106b48f50406e7da7bb8b18eb1315ed0dc87`                                                                             | `stellar contract build --locked` gives the same hash                                                                                                                                                                                                       | 27 Dec 2026 |
| Its token TESTUSD `CAYKCWVMEHSCKRRFN3K5M4E2V2GC2IMQFFX7FJEATRRDUQZWVEDZL6KN`                                                                                    | `readSetup`, `config/deployments.testnet.json`                                                                                                                                                                                                              | 27 Dec 2026 |
| It holds one example of a real list: Embassy of Ireland, Ankara, 13 to 20 June 2026, list id `95aae7c41b17c005fc31e8186325c0a3c82edb7c1099f90b680d5c3f1d2db5a3` | [First](https://stellar.expert/explorer/testnet/tx/905ba062bb8a412284d1787e66f4297f5e4e5d936305a6ba544c50bf583d698e) and [second](https://stellar.expert/explorer/testnet/tx/1f635191b1815f12250b9091d6f201e7ffef8ec43f2caa8c4dc8849db8a56b27) confirmation | 27 Dec 2026 |
| It holds no money, and no school has a limit in it, so nobody can promise there yet                                                                             | `readReserve` gives 0; its agent has sent no transaction                                                                                                                                                                                                    | 27 Dec 2026 |
| Nobody can upgrade it or change its addresses                                                                                                                   | `contracts/arrivalpay/src/lib.rs` has no call for it                                                                                                                                                                                                        | 27 Dec 2026 |

## Official lists

No file is stored and no number is shown. A list with days can be confirmed in the contract. The Czech
consulate publishes one growing list without days, so it can only be checked, and its counts change. Real
lists move no money: `movesMoney` is `false` for all three.

| Office                       | Days                   | Rows | Approved | Refused | Root                                                               | Evidence                                                                                                                                                                    | Measured    |
| ---------------------------- | ---------------------- | ---- | -------- | ------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Czech consulate, Los Angeles | None                   | 734  | 724      | 10      | `0fbe18e0dafe78a14fc380aad78b8a8f1761890e56586bb39f5270b875a7d13b` | `npm run list:check -- --source cz-losangeles`. Takes 40 seconds, because the site asks for a pause between two pages                                                       | 27 Dec 2026 |
| Irish embassy, Abuja         | 7 to 13 September 2026 | 60   | 35       | 25      | `027b053e70dbe63fe526d77ec8e2473ef4fabe0a3a4b2b3e993ca3fd217097eb` | `npm run list:check -- --source ie-abuja --file https://assets.ireland.ie/documents/ApplicationDecisionReport_07.09_13.09.pdf --start 2026-09-07 --end 2026-09-13`          | 27 Dec 2026 |
| Irish embassy, Ankara        | 13 to 20 June 2026     | 224  | 183      | 41      | `132b2dc4d7dc2d117d46c657c812b3d1d0955001cde7a6b84684787447c4b121` | `npm run list:check -- --source ie-ankara --file https://assets.ireland.ie/documents/Ankara_Visa_Decisions_13_June_to_20_June_2026.pdf --start 2026-06-13 --end 2026-06-20` | 27 Dec 2026 |

## Times

From one run of `npm run demo`. The same run made every link under
[Transactions of the demo](#transactions-of-the-demo).

| What                                                         | Measured | Evidence                       | When               |
| ------------------------------------------------------------ | -------- | ------------------------------ | ------------------ |
| From the second confirmation to the family having the money  | 3.5 s    | Printed at the end of the demo | 27 Dec 2026, 20:14 |
| From the start of the command to the family having the money | 52.0 s   | Printed at the end of the demo | 27 Dec 2026, 20:14 |
| From the refund to its use at a new school                   | 16.0 s   | Printed at the end of the demo | 27 Dec 2026, 20:14 |
| The whole demo                                               | 112.2 s  | Printed at the end of the demo | 27 Dec 2026, 20:14 |

The other runs of that day, with nothing else running on the computer, took 3.9 to 5.9 seconds after the
second confirmation, 44 to 54 seconds from the start, 8 to 16 seconds from the refund to the new school,
and 104 to 123 seconds as a whole. One run on a busy computer took 96 seconds until the refund and 151 as a
whole. Most of the time before the refund goes into new accounts and contracts.
In a text, write "a few seconds after the second confirmation" and "about two minutes for the whole demo".

## Fees

In XLM, paid to the network. The rows with a link are from the same run.

| Who and what                                                                       | Fee        | Evidence                                                                                                                   | Measured    |
| ---------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------- | ----------- |
| The family, for its refund                                                         | 0          | It sends no transaction. Printed at the end of the demo                                                                    | 27 Dec 2026 |
| The school, for a promise                                                          | 0.1190801  | [Transaction](https://stellar.expert/explorer/testnet/tx/e287a703c052833d7cf37c7d128264f6551d4117418b206a03d5fce5e8ca0f91) | 27 Dec 2026 |
| The school, for repaying the agent                                                 | 0.0015899  | [Transaction](https://stellar.expert/explorer/testnet/tx/db791e8f6ebc7816db58a3b55d65474741463ae18290622be21b350cd9d27e12) | 27 Dec 2026 |
| The agent, for putting money into the reserve                                      | 0.0102061  | [Transaction](https://stellar.expert/explorer/testnet/tx/a365fc8fc3413c90636c2837d098689cfb47a809aec36940b33649f89b8e8af7) | 27 Dec 2026 |
| The agent, for the limit of a school                                               | 0.0546681  | [Transaction](https://stellar.expert/explorer/testnet/tx/078118330d5a08f3bed6a775841d4829030e39855f31cefe87650ebf3fc5ba96) | 27 Dec 2026 |
| The checker who confirms a list first, with the rent for storing it                | 0.0967640  | [Transaction](https://stellar.expert/explorer/testnet/tx/08af495a374a37ff05fa9d186272c7f60b4972e886e69fb3aa8cb56b06e19127) | 27 Dec 2026 |
| The checker who confirms it second                                                 | 0.0007654  | [Transaction](https://stellar.expert/explorer/testnet/tx/6a1719825a94e1ca03d501eda7cefb7a247f52d3338461c76989ed06d42df576) | 27 Dec 2026 |
| Whoever proves the refusal                                                         | 0.0023277  | [Transaction](https://stellar.expert/explorer/testnet/tx/4888bd64308cbc1db3e032262ceb648ce000acda1aef0d6000f9e8e490872340) | 27 Dec 2026 |
| One payment of the first days                                                      | 0.0000100  | [Transaction](https://stellar.expert/explorer/testnet/tx/bac7c53b02b163795f70b04ad24496720609dc47fc7dc36ff15510e57427366f) | 27 Dec 2026 |
| One swap                                                                           | 0.0000100  | [Transaction](https://stellar.expert/explorer/testnet/tx/7ef2ad5f083c8e76475cf08c49da354514b01260c2c10853a1ea8e1fa7749f5c) | 27 Dec 2026 |
| Daily use in the four examples together                                            | 1.5150718  | Printed at the end of the demo                                                                                             | 27 Dec 2026 |
| Accounts, token and four contracts of the demo                                     | 0.7314123  | Printed at the end of the demo                                                                                             | 27 Dec 2026 |
| New code: the upload                                                               | 1.6316753  | [Transaction](https://stellar.expert/explorer/testnet/tx/26f1b7f44c7b008b23ab8be77fb8992a754cf56a182a484c302b31fb789523d1) | 27 Dec 2026 |
| New code: the first contract from it, which pays the rent of the code for 180 days | 40.3089212 | [Transaction](https://stellar.expert/explorer/testnet/tx/45f121ef5b2a5ff753f979e93bc860e70c2061f448b7399992f69f896a46951b) | 27 Dec 2026 |
| The next contract from the same code                                               | 0.1921576  | [Transaction](https://stellar.expert/explorer/testnet/tx/30d6828be723ae65dca2464ecc45fefc72dd840cba09c3d19ec23295a2633645) | 27 Dec 2026 |

## Transactions of the demo

One run on 27 December 2026. The people, lists and balances are made up, and the transactions are on
Testnet. A step that the demo shows as "Blocked, as it should be" has no link, because nothing was sent.

### Example 1: the visa is refused (Ireland)

Contract `CBT6RMK3IEI5SJN67RU7LY52GTBICVYDG4O2UW6W6OHWRYIOC2RS3FXA`

| Step                                        | Time     | Transaction                                                                                                                                                                     |
| ------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Checker 2 confirms last week's list         | 20:14:55 | [6cbc783309625abd985ccc6e9bff34ecc6de75873509d4b8f5a147e5c1a7d210](https://stellar.expert/explorer/testnet/tx/6cbc783309625abd985ccc6e9bff34ecc6de75873509d4b8f5a147e5c1a7d210) |
| Checker 1 confirms last week's list         | 20:14:55 | [1e49ff40f3893c1fc734abaa6b938317d208b1ac54282fa7dbf5f338c863ddf7](https://stellar.expert/explorer/testnet/tx/1e49ff40f3893c1fc734abaa6b938317d208b1ac54282fa7dbf5f338c863ddf7) |
| The agent puts 100 into the reserve         | 20:14:55 | [a365fc8fc3413c90636c2837d098689cfb47a809aec36940b33649f89b8e8af7](https://stellar.expert/explorer/testnet/tx/a365fc8fc3413c90636c2837d098689cfb47a809aec36940b33649f89b8e8af7) |
| The agent lets the school promise up to 50  | 20:15:00 | [078118330d5a08f3bed6a775841d4829030e39855f31cefe87650ebf3fc5ba96](https://stellar.expert/explorer/testnet/tx/078118330d5a08f3bed6a775841d4829030e39855f31cefe87650ebf3fc5ba96) |
| The school promises to refund 25            | 20:15:10 | [e287a703c052833d7cf37c7d128264f6551d4117418b206a03d5fce5e8ca0f91](https://stellar.expert/explorer/testnet/tx/e287a703c052833d7cf37c7d128264f6551d4117418b206a03d5fce5e8ca0f91) |
| Checker 1 confirms the new list             | 20:15:15 | [08af495a374a37ff05fa9d186272c7f60b4972e886e69fb3aa8cb56b06e19127](https://stellar.expert/explorer/testnet/tx/08af495a374a37ff05fa9d186272c7f60b4972e886e69fb3aa8cb56b06e19127) |
| Checker 2 confirms the new list             | 20:15:20 | [6a1719825a94e1ca03d501eda7cefb7a247f52d3338461c76989ed06d42df576](https://stellar.expert/explorer/testnet/tx/6a1719825a94e1ca03d501eda7cefb7a247f52d3338461c76989ed06d42df576) |
| A stranger proves that the visa was refused | 20:15:25 | [4888bd64308cbc1db3e032262ceb648ce000acda1aef0d6000f9e8e490872340](https://stellar.expert/explorer/testnet/tx/4888bd64308cbc1db3e032262ceb648ce000acda1aef0d6000f9e8e490872340) |
| The school repays the agent, without a fee  | 20:15:30 | [db791e8f6ebc7816db58a3b55d65474741463ae18290622be21b350cd9d27e12](https://stellar.expert/explorer/testnet/tx/db791e8f6ebc7816db58a3b55d65474741463ae18290622be21b350cd9d27e12) |

### Example 2: the visa is approved (Czechia)

Contract `CCPI6CGERANFWK6M436XAAHS7BCLINVI2UVLPE5ZRCIR4TAN5GPGPION`

| Step                                                                           | Time     | Transaction                                                                                                                                                                     |
| ------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The agent puts 100 into the reserve                                            | 20:14:55 | [7566729056d1378aa504e9d65b604daf3792802e5383407e480fa44d83e8d028](https://stellar.expert/explorer/testnet/tx/7566729056d1378aa504e9d65b604daf3792802e5383407e480fa44d83e8d028) |
| The agent lets the school promise up to 50                                     | 20:15:00 | [dc532dd7710e7b24edb8ee33dc9886d929c271f82fe3a123f96361c3b54c1779](https://stellar.expert/explorer/testnet/tx/dc532dd7710e7b24edb8ee33dc9886d929c271f82fe3a123f96361c3b54c1779) |
| The school promises to refund 25                                               | 20:15:10 | [9e4093cfd39f7b1603b75a543d2dd2c33ba8197e1134d1689a12f7b57ca68f67](https://stellar.expert/explorer/testnet/tx/9e4093cfd39f7b1603b75a543d2dd2c33ba8197e1134d1689a12f7b57ca68f67) |
| Checker 1 confirms a list of another visa office (Ireland)                     | 20:15:15 | [e1e5396e2c8990d49b97d43d5f6d1c75b11110927da9b62eecc59284693f46f6](https://stellar.expert/explorer/testnet/tx/e1e5396e2c8990d49b97d43d5f6d1c75b11110927da9b62eecc59284693f46f6) |
| Checker 2 confirms a list of another visa office (Ireland)                     | 20:15:20 | [9e278acf4695fd5c23959fc43f5e0b37a820325b4e8914ea93ffd9e2a630821e](https://stellar.expert/explorer/testnet/tx/9e278acf4695fd5c23959fc43f5e0b37a820325b4e8914ea93ffd9e2a630821e) |
| Checker 1 confirms the new list                                                | 20:15:25 | [2dbdfe979c5b0dc97c5f984ef30b7d8305e867e961130068fb376f134d022d05](https://stellar.expert/explorer/testnet/tx/2dbdfe979c5b0dc97c5f984ef30b7d8305e867e961130068fb376f134d022d05) |
| Checker 2 confirms the new list                                                | 20:15:30 | [89b6df416e239644abb3b9212b514bd5fc2eb5dee81d1f18442296a6324e5516](https://stellar.expert/explorer/testnet/tx/89b6df416e239644abb3b9212b514bd5fc2eb5dee81d1f18442296a6324e5516) |
| A stranger proves that the visa was approved: the promise ends, nobody is paid | 20:15:35 | [d1e2207e42c0377ed872dfb45c4b3749bea2408c7751db58a1a1be3f0395ccf9](https://stellar.expert/explorer/testnet/tx/d1e2207e42c0377ed872dfb45c4b3749bea2408c7751db58a1a1be3f0395ccf9) |

### Example 3: the visa is refused, but the reserve is too low (Czechia)

Contract `CDWFU6UKTA2TJWUWHOGXNBZ32G46VAMC7TIM6X6A5TU2ETNYKOX6ISEI`

| Step                                                                      | Time     | Transaction                                                                                                                                                                     |
| ------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The agent puts 10 into the reserve                                        | 20:14:55 | [0158d31ddacb3f24c4dd62ee32f8e171b6260bfc9feb4a56fa14aa301dee156b](https://stellar.expert/explorer/testnet/tx/0158d31ddacb3f24c4dd62ee32f8e171b6260bfc9feb4a56fa14aa301dee156b) |
| The agent lets the school promise up to 50                                | 20:15:00 | [80fb86141177088f0f1750c4df9fa2a3638790da2068526f65f7738ad5b4d9c0](https://stellar.expert/explorer/testnet/tx/80fb86141177088f0f1750c4df9fa2a3638790da2068526f65f7738ad5b4d9c0) |
| The school promises to refund 25                                          | 20:15:10 | [acd50c7bea78f6b95b1cf71b15c5ca86a25faacf7bf0e3413766c3c67893d984](https://stellar.expert/explorer/testnet/tx/acd50c7bea78f6b95b1cf71b15c5ca86a25faacf7bf0e3413766c3c67893d984) |
| Checker 1 confirms the new list                                           | 20:15:15 | [7c10cb5d2cfa57eeaef161d03271c6f034e0c7fed955d9103dabeaca6f6a4afe](https://stellar.expert/explorer/testnet/tx/7c10cb5d2cfa57eeaef161d03271c6f034e0c7fed955d9103dabeaca6f6a4afe) |
| Checker 2 confirms the new list                                           | 20:15:20 | [cc8f1acdc8c58f0aef20f70f82b55cf48ddd45aa1df3d0eed039dd95b98181ca](https://stellar.expert/explorer/testnet/tx/cc8f1acdc8c58f0aef20f70f82b55cf48ddd45aa1df3d0eed039dd95b98181ca) |
| A stranger proves that the visa was refused: it is recorded, not paid yet | 20:15:25 | [d50c3337c65cfe7717f0d97507fa21e866220b284d25db8c7ef20e763ef068da](https://stellar.expert/explorer/testnet/tx/d50c3337c65cfe7717f0d97507fa21e866220b284d25db8c7ef20e763ef068da) |
| The agent adds 90                                                         | 20:15:30 | [4c7124d74f59092fcc01ff22fe14bb7986838fc8235061e25dcda35c306b0753](https://stellar.expert/explorer/testnet/tx/4c7124d74f59092fcc01ff22fe14bb7986838fc8235061e25dcda35c306b0753) |
| The same proof again: now the family is paid                              | 20:15:35 | [0393cc8179c44208b56e3dfdb045087f714b59989441f7b24d0ea737cbd47969](https://stellar.expert/explorer/testnet/tx/0393cc8179c44208b56e3dfdb045087f714b59989441f7b24d0ea737cbd47969) |

### Example 4: rules that normally wait for days, with short time limits

Contract `CBONUTNPQADZB2UMFBSS7HWG64AL2ZZMLUQ5PWYRIALDDNVP5JELI72H`

| Step                                                                | Time     | Transaction                                                                                                                                                                     |
| ------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The agent puts 10 into the reserve                                  | 20:14:55 | [9eb61d49df9b0a9f23c33c350c0e1c9ee03a987d7777b5c6ef7a1e2a5ebcdf3c](https://stellar.expert/explorer/testnet/tx/9eb61d49df9b0a9f23c33c350c0e1c9ee03a987d7777b5c6ef7a1e2a5ebcdf3c) |
| The agent lets the school promise up to 50                          | 20:15:00 | [51131aafeac8ca12623056bd556279cd0203df00181c48e328ea54bcfedc5185](https://stellar.expert/explorer/testnet/tx/51131aafeac8ca12623056bd556279cd0203df00181c48e328ea54bcfedc5185) |
| The school makes a promise that nobody will need                    | 20:15:10 | [7caebf1049ff815aa0484685e8ffed560e9622d5e99b8170c7bbbaa0e5309812](https://stellar.expert/explorer/testnet/tx/7caebf1049ff815aa0484685e8ffed560e9622d5e99b8170c7bbbaa0e5309812) |
| The school promises to refund 25                                    | 20:15:15 | [3db5eed32123104aa655fe0d756f0cba5aac3b320a6f6505e49797318da25a43](https://stellar.expert/explorer/testnet/tx/3db5eed32123104aa655fe0d756f0cba5aac3b320a6f6505e49797318da25a43) |
| The agent announces that it will take out 10                        | 20:15:20 | [13be8f3460a2990166a2c34c6f21da81c8cabca0a3291468f606392e746d819f](https://stellar.expert/explorer/testnet/tx/13be8f3460a2990166a2c34c6f21da81c8cabca0a3291468f606392e746d819f) |
| Checker 1 confirms the new list                                     | 20:15:25 | [6c46d2fc68456debbdc1ba0fc4c2308ca18665cc44c4e92edc0b13010b785926](https://stellar.expert/explorer/testnet/tx/6c46d2fc68456debbdc1ba0fc4c2308ca18665cc44c4e92edc0b13010b785926) |
| Checker 2 confirms the new list                                     | 20:15:30 | [5d90ac8e1743df05af2ffaf88e1bc11c26d15730368f42cfc902fbb3d1475846](https://stellar.expert/explorer/testnet/tx/5d90ac8e1743df05af2ffaf88e1bc11c26d15730368f42cfc902fbb3d1475846) |
| A stranger proves that the visa was refused: the reserve is too low | 20:15:35 | [748ce4208889951ca3bc25d6f040cf1b27cae81d2dc2c07462f4451194a1d3fc](https://stellar.expert/explorer/testnet/tx/748ce4208889951ca3bc25d6f040cf1b27cae81d2dc2c07462f4451194a1d3fc) |
| The agent adds 90                                                   | 20:15:50 | [616d97b3f037834a7f285a987ceede981e589b20ed576ec9f0962790b55924af](https://stellar.expert/explorer/testnet/tx/616d97b3f037834a7f285a987ceede981e589b20ed576ec9f0962790b55924af) |
| The same proof again: now the family is paid                        | 20:15:55 | [230214470cdaa134f8fe655c855eb5ae33938f4753a2eb7a2ec50d6544241d05](https://stellar.expert/explorer/testnet/tx/230214470cdaa134f8fe655c855eb5ae33938f4753a2eb7a2ec50d6544241d05) |
| The agent takes out the announced 10                                | 20:16:00 | [425b154e5e751753bbbfeecf192ef6b1ae5aabb5317710469091a2fafd7a73e5](https://stellar.expert/explorer/testnet/tx/425b154e5e751753bbbfeecf192ef6b1ae5aabb5317710469091a2fafd7a73e5) |
| The school repays late, with a fee of 1 %                           | 20:16:20 | [de4582b97b4de6c1039b68219d40e8a4f0b07aa9a7f44a318fb400361441df9a](https://stellar.expert/explorer/testnet/tx/de4582b97b4de6c1039b68219d40e8a4f0b07aa9a7f44a318fb400361441df9a) |
| Anyone closes the unused promise after its time                     | 20:16:25 | [017729886a5e1fe427cf36fc9e20172cc08808437a457973a71ca10f48017284](https://stellar.expert/explorer/testnet/tx/017729886a5e1fe427cf36fc9e20172cc08808437a457973a71ca10f48017284) |

### First days: plain payments, no contract

| Step                                                | Time     | Transaction                                                                                                                                                                     |
| --------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The family pays the application fee from its refund | 20:15:40 | [bac7c53b02b163795f70b04ad24496720609dc47fc7dc36ff15510e57427366f](https://stellar.expert/explorer/testnet/tx/bac7c53b02b163795f70b04ad24496720609dc47fc7dc36ff15510e57427366f) |
| The family pays the link that the student sent      | 20:15:50 | [3abe3e9c15d917b1f0e6e3b54f2110d71bb7681a639cc00ee1cd2930cabb9019](https://stellar.expert/explorer/testnet/tx/3abe3e9c15d917b1f0e6e3b54f2110d71bb7681a639cc00ee1cd2930cabb9019) |
| The student presses Pay twice: there is one payment | 20:16:00 | [33c49ea49a7f4859c5110827b30eb9a53d05d32e348552022b46d4fa35c2c1cb](https://stellar.expert/explorer/testnet/tx/33c49ea49a7f4859c5110827b30eb9a53d05d32e348552022b46d4fa35c2c1cb) |
| The student buys a SIM card                         | 20:16:10 | [cc69fc302a3db3d702f8909a969946bacda59542117694b0a93852c2202ffbb4](https://stellar.expert/explorer/testnet/tx/cc69fc302a3db3d702f8909a969946bacda59542117694b0a93852c2202ffbb4) |

### XLM into TESTUSD: at a made-up rate

| Step                        | Time     | Transaction                                                                                                                                                                     |
| --------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The demo offers 100 TESTUSD | 20:16:15 | [b608b2138c744f371d787fac0aefd2b0c22cfe5eb41431b6faf58d7e95eccbba](https://stellar.expert/explorer/testnet/tx/b608b2138c744f371d787fac0aefd2b0c22cfe5eb41431b6faf58d7e95eccbba) |
| The student swaps 20 XLM    | 20:16:20 | [7ef2ad5f083c8e76475cf08c49da354514b01260c2c10853a1ea8e1fa7749f5c](https://stellar.expert/explorer/testnet/tx/7ef2ad5f083c8e76475cf08c49da354514b01260c2c10853a1ea8e1fa7749f5c) |

## Tried on Testnet

The demo runs every call that changes the contract except `release`. It shows a refusal that is paid at
once, a refusal that has to wait for money, an approval and a promise that ran out, a second press of
Pay, the search for a payment, and a swap with its minimum.

Outside the demo:

| What                                                                    | Evidence                                                                                                                   | When               |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| The family closes a promise that was paid elsewhere (`release`)         | [Transaction](https://stellar.expert/explorer/testnet/tx/1e4e0e749e0dbad19a0bdebb430b6a550fc38c2da10f35fc50d68b6691e19391) | 27 Dec 2026, 17:21 |
| Money to a student without a request (`sendToStudent`)                  | [Transaction](https://stellar.expert/explorer/testnet/tx/77677afba3968c6cb663241e9328818a2dd11cf5c6b394af8ff1b12b06d53193) | 27 Dec 2026, 18:26 |
| A new trustline through the session of the account (`prepareTrustline`) | [Transaction](https://stellar.expert/explorer/testnet/tx/fd4116ea4f1d3526bd54f37940b3cf59529ad1b5a472b1a35bbf3a8b3d79fc72) | 27 Dec 2026, 19:27 |
| Renewing a stored list with the command in [CONTRACT.md](CONTRACT.md)   | [Transaction](https://stellar.expert/explorer/testnet/tx/9636ee043025a5003052a8017ee89bc1502a5e425ae07143494dc7df18941733) | 27 Dec 2026, 17:02 |
| A row of a real list, checked on chain and not sent                     | `npm run check:ankara`                                                                                                     | 27 Dec 2026        |

## Tested only with a stand-in network

Nobody has seen these on Testnet. The tests put a stand-in in the place of the servers.

| What                                                                                           | Evidence                                                      | Checked     |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------- |
| An archived promise is restored, paid, released or closed                                      | `contracts/arrivalpay/src/test/archive.rs`                    | 27 Dec 2026 |
| A call that has to restore archived data is offered below the fee limit and explained above it | `packages/stellar/src/network/session.test.ts`                | 27 Dec 2026 |
| The queue of the network is full                                                               | `submission.test.ts` and `session.test.ts` in the same folder | 27 Dec 2026 |
| The connection is lost after a transaction was sent, and its result is unknown                 | `submission.test.ts` and `session.test.ts` in the same folder | 27 Dec 2026 |
| A program starts again while a payment is still unknown                                        | `packages/stellar/src/first-days/pay.test.ts`                 | 27 Dec 2026 |
| Two accounts pay the same request in one program                                               | `packages/stellar/src/first-days/pay.test.ts`                 | 27 Dec 2026 |
| A payment is found behind 50, 200 and 401 newer ones                                           | `packages/stellar/src/first-days/find-payment.test.ts`        | 27 Dec 2026 |
| The search breaks off, or the history server is behind the network                             | `find-payment.test.ts` and `pay.test.ts` in the same folder   | 27 Dec 2026 |

The demo itself was also run by hand while one server at a time could not be reached from the computer. It
stopped with a sentence and exit code 1. No command of this repository repeats that.

## Not tried

| What                                                                                                                                                       | Checked     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| No wallet and no web page have been connected. The packages were built for a browser and ran without the globals of Node (`scripts/browser-build.test.ts`) | 27 Dec 2026 |
| There has been no independent security audit                                                                                                               | 27 Dec 2026 |

## Estimates

These are calculated, not measured. Always write them as estimates.

| What                                                             | Estimate                                                                 | Calculated  |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------- |
| How long the lasting contract stays stored without a renewal     | Until about 25 June 2027, if a ledger takes five seconds (`storedUntil`) | 27 Dec 2026 |
| What it costs to restore the code of a contract from the archive | Not measured. It may be above the limit of 1 XLM for daily calls         | 27 Dec 2026 |

## For the interface

Everything a screen needs, without reading the contract. Import from `@arrivalpay/core`, which works
without a network, and from `@arrivalpay/stellar`, which asks Testnet. The order of the calls for each
screen is in [EXTENDING.md](EXTENDING.md#4-a-new-screen). Compared with the code and its tests on 27
December 2026.

### Conventions

- **Amounts** of the refund are `bigint` in units of 0.0000001. Amounts of the first days are text such as
  `"25"`. `parseAmount("25")` gives `250000000n`, `formatAmount(250000000n)` gives `"25.0000000"`, and
  `displayAmount("25.0000000")` gives `"25.00"`.
- **Times** are unix seconds.
- **Errors** are thrown, and `error.message` is a sentence that can be shown as it is. `SorobanError` and
  `StellarError` also have a `code`.
- **Signing:** a `Signer` is `{ address, sign(prepared) }`. `prepared` has `method`, `xdr`, `fee` (the most it can
  cost, in XLM), `expected` (what the call would return now), `hash` and `expiresAt`. `sign` returns the signed
  transaction as XDR text.
- **A result** of something that was sent is `{ hash, state, message?, fee?, value? }`. `transactionUrl(hash)`
  gives its link.

| `state`     | Meaning                                                                 | What to show                                                           |
| ----------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `confirmed` | It is on the chain. `value` is what the call returned                   | Done, with the link                                                    |
| `failed`    | It changed nothing except perhaps the network fee, and it no longer can | `message`. The person can try again                                    |
| `pending`   | The result is unknown. It can still run, for at most three minutes      | `message` and the link. Never call it failed, and offer no new payment |

### States of a promise

`readPromise(contractId, { school, code })` gives `null` or
`{ source, family, amount, signedAt, termEnd, agentPaidAt, status }`. `claimWindow` and `lateGrace` are in
`(await readSetup(contractId)).times`.

| `status`       | Look also at                    | Meaning                                                                         | What can happen next                                                                            |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `null`         |                                 | The school has no promise with this code                                        | The school signs, or the family asks for the right file                                         |
| `Signed`       | now ≤ `termEnd + claimWindow`   | The promise is open. No decision is proven                                      | `settle` with a list. The school can also `pay` the family itself, and the family can `release` |
| `Signed`       | now > `termEnd + claimWindow`   | A refusal can no longer be proven                                               | Anyone can `expire`. `pay` and `release` still work                                             |
| `OwedToFamily` |                                 | The refusal is proven, but the reserve was too low. The family waits            | The same `settle` again once `readReserve` is at least `amount`, or `pay`, or `release`         |
| `OwedToAgent`  | now ≤ `agentPaidAt + lateGrace` | The family has its money. The school owes `amount` to the agent                 | `pay` without a fee                                                                             |
| `OwedToAgent`  | now > `agentPaidAt + lateGrace` | The same, and the repayment is late                                             | `pay` with the fee. `prepared.expected` is the sum at that moment                               |
| `Closed`       | `agentPaidAt` is not 0          | The family was paid from the reserve, and the school has repaid it              | Nothing                                                                                         |
| `Closed`       | `agentPaidAt` is 0              | It ended without the reserve: approved, paid by the school, released or run out | Nothing. The record does not say which of these, so show only that it is closed                 |

### Refund: functions that send something

`new RefundClient(contractId, signer, unresolved?)`. The signer must be the one in the first column. Each call
costs a network fee, and above 1 XLM it is not offered for signing.

| Who     | Function                           | Input                                  | `value` of the result                                                                     |
| ------- | ---------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------- |
| Agent   | `setLimit(school, limit)`          | Address, `bigint`                      | None                                                                                      |
| Agent   | `deposit(units)`                   | `bigint`                               | None                                                                                      |
| Agent   | `announceWithdraw(units)`          | `bigint`                               | None                                                                                      |
| Agent   | `withdraw(units)`                  | `bigint`, at most the announced amount | None                                                                                      |
| School  | `signPromise(file)`                | `RefundFile`                           | None. It checks the family's account before the signature                                 |
| Checker | `confirmList(data)`                | `list.data` from `readVisaList`        | The list id                                                                               |
| Anyone  | `settle(file, list)`               | `RefundFile`, `VisaList`               | `"OwedToAgent"`: paid. `"OwedToFamily"`: recorded, the family waits. `"Closed"`: approved |
| Anyone  | `pay({ school, code })`            | The refund file also fits              | The amount paid, `bigint`                                                                 |
| Family  | `release({ school, code }, units)` | The promised amount once more          | None                                                                                      |
| Anyone  | `expire({ school, code })`         | The refund file also fits              | None                                                                                      |

`settle` makes the application number public. Say so before the person signs.

### Refund: functions that only read

They need no account and cost nothing.

| Function                                         | Result                                                                                                               |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `readPromise(contractId, { school, code })`      | The promise, or `null`                                                                                               |
| `checkFileOnChain(file)`                         | `{ promise, mismatches }`. Without a mismatch the file and the promise agree. Each one has a `field` and a `message` |
| `readReserve(contractId)`                        | The money that is ready, `bigint`                                                                                    |
| `readSchool(contractId, school)`                 | `{ limit, openTotal }`. The difference is what the school can still promise                                          |
| `readConfirmations(contractId, list.id)`         | 0 to 3. The list counts from 2                                                                                       |
| `readPendingWithdrawal(contractId)`              | `null` or `{ amount, announcedAt, earliest, latest, state }`, with `"waiting"`, `"open"` or `"over"`                 |
| `readSetup(contractId)`                          | `{ token, agent, checkers, times }`                                                                                  |
| `readTokenAsset(token)`                          | `{ code, issuer }`, the `asset` for the first days                                                                   |
| `readBalance(token, address)`                    | `bigint`                                                                                                             |
| `checkRow(contractId, list, { number, result })` | `true` or `false`, without publishing the number                                                                     |

The contract gives no list of its promises. A screen can only show a promise whose school and code it knows,
for example from the refund file, so a school has to keep the codes of its promises.

### Refund file and decision lists

| Function                                        | Result                                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `parseVisaSource(json)`                         | The settings of an office, from a file of `config/sources`                                                                     |
| `createRefundFile(office, terms)`               | A `RefundFile`. `terms` is `{ contract, school, family, amount, number, termEnd }`. Only for an office with `movesMoney: true` |
| `refundFileText(file)`, `parseRefundFile(text)` | The text that the family saves, and back. A changed file is refused                                                            |
| `listPeriod(firstDay, lastDay)`                 | `{ start, end }` from two days such as `"2026-06-13"`                                                                          |
| `readVisaList(office, bytes, period)`           | `{ id, data, rows, approved, refused }`                                                                                        |
| `resultFor(list, number)`                       | `"Approved"`, `"Refused"` or `"NotListed"`, which means that there is no decision yet                                          |
| `readPageList(office, pages)`                   | A cumulative list: `{ source, textSha256, root, rows, approved, refused }`. It cannot be used with `settle`                    |
| `isListed(pageList, { number, result })`        | `true` or `false`                                                                                                              |
| `sourceId(office.id)`                           | The value of `promise.source`, to find the name of the office                                                                  |

- With the standard times, `termEnd` must be 270 to 365 days ahead.
- The refund file holds the application number and the salt. It stays with the family and the school.
- Test money moves only with the two made-up offices. Their lists are text files with one line for each
  application, such as `00000042 Refused` for `test-ie` or `LOSA000000000042 Refused` for `test-cz`.

### First days

One `SigningSession(signer, unresolved?)` for each account. `client.session` of a `RefundClient` is one.

| Function                                         | Result                                                                                                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `parsePlaces(json)`                              | `{ paymentPage, places }` from `config/first-days.json`                                                                                  |
| `PAYMENT_KINDS`                                  | The kinds and their labels: `transport`, `housing`, `sim`, `food`, `application-fee`, `family-support`                                   |
| `createRequest(terms, asset, seconds?)`          | A request. `terms` is `{ recipient, recipientName, amount, kind, description }`. It is valid for one hour, or for at most 24             |
| `requestLink(request, page)`                     | The link                                                                                                                                 |
| `readRequest(link, page, asset)`                 | The request, checked                                                                                                                     |
| `previewRequest(request)`                        | `{ to: { address, claimedName }, amount, asset, purpose: { kind, label, description }, expiresAt }`. Show all of it before the signature |
| `payRequest(session, request, asset)`            | `{ hash, state, message?, fee?, alreadyPaid, paidBy, expiresAt? }`. With `alreadyPaid: true` nothing was sent now                        |
| `findPayment(request)`                           | `{ state: "paid", hash, paidBy }`, `{ state: "not-paid" }` or `{ state: "unchecked" }`, which means that nobody knows                    |
| `sendToStudent(session, student, amount, asset)` | A result. Every call is a new payment                                                                                                    |
| `loadAccount(address, asset)`                    | `null` if there is no account, or `{ address, xlm, assetBalance, assetAccess, assetLimit, ledger }`                                      |
| `prepareTrustline(address, asset)`               | For `session.send(() => prepareTrustline(address, asset))`. `prepared.reserve` is the XLM that the account must keep in addition         |
| `quoteSwap(address, xlm, asset)`                 | `{ send, asset, expected, atLeast, fee }`. Show `atLeast` before the signature                                                           |
| `swapXlm(session, quote)`                        | A result. If less than `atLeast` would arrive, nothing happens                                                                           |

`assetAccess` is `"missing"` (open a trustline first), `"authorized"`, `"restricted"` (frozen by the issuer) or
`"full"`.

### Error sentences

Errors of the contract, as `SorobanError`:

| Number | `code`               | Sentence                                                               |
| ------ | -------------------- | ---------------------------------------------------------------------- |
| 101    | `ALREADY_EXISTS`     | This school already has a promise with this code.                      |
| 102    | `NOT_FOUND`          | The contract has no such promise or list.                              |
| 103    | `INVALID_CONFIG`     | The contract cannot be set up with these checkers, times or fee.       |
| 104    | `INVALID_TERMS`      | Check the amount, the end date and the addresses. One is not allowed.  |
| 105    | `LIMIT_EXCEEDED`     | This promise is above the limit that the agent set for the school.     |
| 106    | `NOT_CHECKER`        | This account is not one of the three list checkers.                    |
| 107    | `INVALID_LIST`       | The dates of this decision list are not allowed.                       |
| 108    | `LIST_NOT_CONFIRMED` | Two checkers have not confirmed this decision list yet.                |
| 109    | `WRONG_SOURCE`       | This decision list comes from another visa office.                     |
| 110    | `OLD_LIST`           | This decision list starts before the school signed the promise.        |
| 111    | `INVALID_PROOF`      | The application does not match the promise and the decision list.      |
| 112    | `EXPIRED`            | The time to prove a decision for this promise is over.                 |
| 113    | `TOO_EARLY`          | It is too early for this. The waiting time is not over yet.            |
| 114    | `TOO_LATE`           | The announced withdrawal is no longer valid. Announce it again.        |
| 115    | `ALREADY_SETTLED`    | The decision on this application is already recorded.                  |
| 116    | `ALREADY_CLOSED`     | This promise is already closed.                                        |
| 117    | `WRONG_STATE`        | This is not possible in the current state of the promise.              |
| 118    | `NOT_ENOUGH_MONEY`   | The contract does not hold enough free money for this.                 |
| 119    | `WRONG_AMOUNT`       | The amount does not match the promised or announced amount.            |
| 120    | `NOT_ANNOUNCED`      | The agent has not announced a withdrawal, so nothing can be taken out. |

Other errors. A slash separates two sentences, and a part in angle brackets is filled in.

| Error          | `code`              | Sentence                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SorobanError` | `TOKEN_BALANCE`     | The payment is not possible: the payer has too little, or the receiver has no room for it.                                                                                                                                                                                                                                                                            |
| `SorobanError` | `TOKEN_TRUSTLINE`   | One of the accounts has no trustline for this asset.                                                                                                                                                                                                                                                                                                                  |
| `SorobanError` | `FAMILY_ACCOUNT`    | The family account \<reason\>. For example: does not exist on Testnet yet, or has no trustline for TESTUSD. The family must open one first                                                                                                                                                                                                                            |
| `SorobanError` | `WRONG_FILE`        | Only the school in the refund file can sign it. / The refund file belongs to another contract.                                                                                                                                                                                                                                                                        |
| `SorobanError` | `NOT_LISTED`        | This application is not in this list. That is not a refusal. Wait for the list that has it.                                                                                                                                                                                                                                                                           |
| `SorobanError` | `OTHER_SIGNATURE`   | This action needs the signature of another account. Switch to the account it belongs to.                                                                                                                                                                                                                                                                              |
| `SorobanError` | `FEE_LIMIT`         | The estimated network fee is above the limit of \<limit\> XLM, so nothing was sent.                                                                                                                                                                                                                                                                                   |
| `SorobanError` | `NEEDS_RENEWAL`     | The contract needs to be renewed before this action. Your refund record is still there. Ask whoever runs the contract to renew it.                                                                                                                                                                                                                                    |
| `SorobanError` | `NETWORK_BUSY`      | Stellar Testnet is busy and has not taken this request yet. Try again in a minute.                                                                                                                                                                                                                                                                                    |
| `SorobanError` | `NOT_CONFIRMED`     | Another transaction is still being sent. / Your earlier transaction \<hash\> is not confirmed yet. Nothing new was sent. Try again in a few minutes.                                                                                                                                                                                                                  |
| `SorobanError` | `WRONG_NETWORK`     | The server did not confirm that this is Stellar Testnet. Nothing was signed. (Or, after earlier steps: This step was not signed. Steps that were completed before it stay on the chain.)                                                                                                                                                                              |
| `SorobanError` | `ACCOUNT_MISSING`   | This account needs to exist and hold XLM on Testnet before it can use the contract.                                                                                                                                                                                                                                                                                   |
| `SorobanError` | `WALLET_REJECTED`   | The transaction was not signed. Nothing was sent.                                                                                                                                                                                                                                                                                                                     |
| `SorobanError` | `SIMULATION_FAILED` | The network rejected this request before any signature was needed. Refresh and try again.                                                                                                                                                                                                                                                                             |
| `SorobanError` | `INVALID_RESPONSE`  | The contract returned no result. / The token is not the contract of a Stellar asset. / The contract record could not be read, so it is not known whether a withdrawal is announced. Try again.                                                                                                                                                                        |
| both           | `NETWORK`           | Could not reach Stellar Testnet. Check your connection and try again. / The history server is behind the network. Try again later.                                                                                                                                                                                                                                    |
| `StellarError` | `NOT_CHECKED`       | Could not check whether this request is already paid, so no payment was sent. Try again in a few minutes.                                                                                                                                                                                                                                                             |
| `StellarError` | `LOW_BALANCE`       | Your \<asset\> balance is too low for this payment. Nothing was sent. / Your \<asset\> is frozen by its issuer.                                                                                                                                                                                                                                                       |
| `StellarError` | `LOW_RESERVE`       | Keep enough XLM for the reserve of your account and the network fee. / More Testnet XLM is needed. This account needs at least \<amount\> XLM outside selling liabilities to add \<asset\> access.                                                                                                                                                                    |
| `StellarError` | `RECIPIENT`         | You cannot pay yourself. Switch to another account. / The recipient account does not exist on Testnet yet. / The recipient has no trustline for \<asset\>, so it cannot receive it. / The recipient is frozen for \<asset\>. / The recipient has no room for this amount. / The recipient needs a memo of its own, like an exchange account. Ask for another address. |
| `StellarError` | `ACCOUNT_MISSING`   | Your account does not exist yet. / Activate your Testnet account with test XLM before enabling \<asset\>.                                                                                                                                                                                                                                                             |
| `StellarError` | `TRUSTLINE_EXISTS`  | This account already has a \<asset\> trustline. Refresh its status.                                                                                                                                                                                                                                                                                                   |
| `StellarError` | `NO_TRUSTLINE`      | Your account has no trustline for \<asset\>, or it is frozen. Open one first. / Your account has no room for so much \<asset\>.                                                                                                                                                                                                                                       |
| `StellarError` | `NO_OFFER`          | Nobody offers \<asset\> for this much XLM now.                                                                                                                                                                                                                                                                                                                        |
| `StellarError` | `RATE_CHANGED`      | The rate has changed, and less than \<amount\> \<asset\> would arrive. Nothing was sent. Ask for a new quote.                                                                                                                                                                                                                                                         |
| `StellarError` | `INVALID_RESPONSE`  | The wallet returned a different transaction. Nothing was submitted. / The selected account has not signed this transaction. Multisig co-signing is not supported yet. / The network returned an unusual fee or reserve. Try again later.                                                                                                                              |

Input that is wrong before any network is asked throws a plain `Error` without a code, again with a sentence:

- **Payment link:** This payment link is damaged or incomplete. Ask for a new one. / This link does not lead
  to the ArrivalPay payment page. / This request was made for another version of ArrivalPay. Ask for a new
  one. / This request is for another network. Only Stellar Testnet is supported. / This request asks for
  another asset than \<asset\> of the known issuer. / This request has expired. Ask for a new one. / This
  request is valid for more than 24 hours, which is not allowed. / This payment request is damaged. Ask for
  a new one.
- **Making a request:** This kind of payment is not known. / The amount is missing. / The amount must be more
  than zero and at most 10,000. / The name of the recipient must have 1 to 60 visible characters on one line.
  / The description must have 1 to 120 visible characters on one line. / The recipient address is not valid.
  Ask for it again. / The recipient address starts with M and can belong to an exchange. Ask for one with G. /
  The recipient address starts with C, so it is a contract. Ask for one with G.
- **Refund file:** This is not an ArrivalPay refund file, or it is damaged. / This refund file was changed or
  damaged. Use the original copy. / The code in this refund file does not belong to its application number. /
  The field "\<field\>" in the refund file is not valid. / This is not an application number of the chosen visa
  office. / The lists of this visa office can only be checked. No promise is made for it.
- **Amount:** Amount must use at most 7 decimal places. / Amount exceeds the Stellar limit. / The amount must
  be more than zero.
- **Decision list:** a sentence that names the page or the position of the row, never its number. For example:
  Page 1 of the file says 2026-06-13 to 2026-06-20, but 2026-06-06 to 2026-06-12 was expected.

The sentences of `checkFileOnChain` are in `mismatches[].message` and are not thrown.
