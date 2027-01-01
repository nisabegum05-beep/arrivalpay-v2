<p align="center">
  <a href="https://arrivalpay.vercel.app"><img src="apps/web/public/logo.svg" width="112" alt="ArrivalPay, open the app"></a>
</p>

<h1 align="center">ArrivalPay</h1>

<h3 align="center"><em>Visa refused. Family refunded.</em></h3>

<p align="center">
  One student paid <strong>€2,540</strong> to a language school. That is eight months of work, the student told <a href="https://www.rte.ie/news/education/2026/0501/1571154-english-language-schools/">RTÉ</a>.<br>
  The visa was refused in January 2025. The <strong>€2,177</strong> was <a href="https://www.rte.ie/news/education/2026/0515/1573585-fees-visas/">only on its way in May 2026</a>, after the immigration authorities wrote to the school.
</p>

<p align="center">
  <strong>ArrivalPay is for this moment.</strong> When a student's visa is refused, their family gets the refund the school promised, paid from money the education agency keeps ready. The school then owes the agency. On Stellar, the school, the family and the agency see the same promise and the same ready money, and the refund arrives in seconds.
</p>

<p align="center">
  Built for language schools, private high schools and universities around the world, and the families who pay them.
</p>

<p align="center">
  <a href="https://arrivalpay.vercel.app"><img src="docs/images/open-the-app.svg" height="48" alt="Open the app"></a>
  <a href="https://stellar.expert/explorer/testnet/tx/25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7"><img src="docs/images/live-on-stellar-testnet.svg" height="48" alt="Live on Stellar testnet"></a>
  <a href="https://arrivalpay.vercel.app/arrivalpay-demo.mp4"><img src="docs/images/watch-the-demo.svg" height="48" alt="Watch the demo"></a>
</p>

**Try it now**

- **In less than a minute:** [open the app](https://arrivalpay.vercel.app) and press `Play it for me`
- **Without a wallet:** [open the app](https://arrivalpay.vercel.app) and press `Start demo`
- **With your own wallet:** open the app and press `Use your own wallet`
- **In a terminal:** `npm ci && npm run demo`

<p align="center">
  <a href="https://arrivalpay.vercel.app/arrivalpay-demo.mp4"><img src="docs/images/demo-film.jpg" width="640" alt="Watch the ArrivalPay demo film, 90 seconds: a visa is refused, and the family gets its refund from the agency's ready money."></a>
</p>
<p align="center">
  <sub>Watch the demo: 90 seconds, with sound and captions.</sub>
</p>

<p align="center">
  <img src="docs/images/refund.gif" width="520" alt="The school has signed that it owes the family 25 if the visa is refused. The visa is refused, the family presses Get my refund, and 0 becomes 25.">
</p>

<p align="center">
  <sub>A refund on the family's screen, on Stellar testnet. The wait of 7 seconds is shortened.</sub><br>
  On chain: <a href="https://stellar.expert/explorer/testnet/tx/25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7">a refund of 25</a> · <a href="https://stellar.expert/explorer/testnet/contract/CB3K4ZN3KW5MFJ25QL44FTODP4MHI5NALNE5EUWPPJJVTNV5NRPON2T2">the contract that paid it</a>
</p>

## Measured

| What                                                              | Result                                                            |
| ----------------------------------------------------------------- | ----------------------------------------------------------------- |
| From the second check of the list to the family's refund          | **5.7 seconds**                                                   |
| The refund: promised and received                                 | **25 of 25**                                                      |
| Network fees from the school's promise to its repayment           | **0.22 XLM in all, and the family doesn't have to pay any of it** |
| Real visa decisions that our code read and proved                 | **1,029 of 1,029**, from three visa offices                       |
| The same decisions with the answer changed                        | **1,029 of 1,029 rejected**                                       |
| Random sequences of contract calls after which the money added up | **1,000 of 1,000**                                                |

Measured on 27 and 29 December 2026, on Stellar testnet and on public visa lists. The real lists themselves move no money. [Every number with its evidence](docs/FACTS.md)

**A copy of a real list has moved test money.** We took the list that Ireland's embassy in Ankara published for 13 to 20 June 2026 and replaced the application numbers and the dates. Every decision stayed as published. Two checkers confirmed the copy, and a refusal in it [paid the family 25 test dollars](https://stellar.expert/explorer/testnet/tx/36c81fc4be908f03212f487d3d0ae832d1e9f5d4405614699592c67042e2a513).

## What families go through

**Why I built this.** A friend of mine, a computer engineering student from Türkiye, wanted to study at a university in Germany. My friend took language exams, prepared document after document, and set aside the money the university asked for. Then came the wait for the visa. Watching that wait made me ask: if the answer is no, what happens to the money? That question became ArrivalPay.

Many families face the same question. They pay a school before they know if the visa will be approved. If it is refused, many don't know what they will get back, or when.

**This is not about one country.** Ireland is only one example. It happens in other countries, too:

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/cases-phone.svg">
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/cases-dark.svg">
    <img src="docs/images/cases-light.svg" width="840" alt="A map of the world with real cases of refunds after a refused visa. South Korea: 170 students refused, about half of their fees already spent. Türkiye: The refund came more than 11 months after the refusal. France: Students without a visa could not get their fees back. United Kingdom: A student said that an £8,000 deposit was kept. Czechia: Several complaints about fees that were not refunded. Canada: The college promised a refund only after a news team asked. New Zealand: Four requests for help with a refund in one year. Ireland: More than 250 young people struggled to get refunds, agencies said. A student with a suitcase says: Ireland is only one example.">
  </picture>
</p>

**We looked for the evidence.** We found cases in eight countries, in the news and on official pages. In Ireland alone, more than 100 students had contacted the Irish Council for International Students about late or missing refunds after a refusal by July 2026 ([The Irish Times](https://www.irishtimes.com/ireland/education/2026/07/18/language-schools-face-sanctions-after-inquiry-into-alleged-failure-to-return-student-fees/)).

| Where                        | What happened                                                                                                                    | Source                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Language course, Türkiye     | A student from India got 190,000 lira back more than 11 months after the refusal, once the ombudsman had stepped in              | [DHA](https://www.dha.com.tr/gundem/vizesi-reddedilen-hintli-ogrencinin-turkce-egitim-ucreti-kdk-karariyla-iade-edildi-2876701) |
| Language course, South Korea | All 170 admitted students were refused the visa. The college had already spent about half of the fees                            | [Korea Herald](https://www.koreaherald.com/article/10792665)                                                                    |
| Private school, France       | Foreign students who did not get a visa could not get their fees back, the mediator for education reports                        | [French Senate](https://www.senat.fr/rap/l25-350/l25-3501.pdf#page=16)                                                          |
| University, UK               | A student said that the university kept an £8,000 deposit after the visa was refused                                             | [PIE News](https://thepienews.com/the-pie-investigates-the-real-cost-of-non-refundable-deposits)                                |
| Private high school, UK      | The family pays a full term before it gets the visa papers. After a refusal, the school keeps a deposit and a fee, £2,500 in all | [Its fee page](https://northlondongrammar.com/school-fees/)                                                                     |
| Colleges, Czechia            | The Indian embassy in Prague received several complaints that fees were not refunded after a refused visa                        | [Embassy of India](https://www.eoiprague.gov.in/page/advisory-for-indian-students/)                                             |
| College, Canada              | The refusal came 17 days after the last day for refunds. The college promised the money only after a news team had asked         | [CBC News](https://www.cbc.ca/lite/story/1.6703281)                                                                             |
| Language schools, Ireland    | Three agencies in Mongolia said that more than 250 young people were struggling to get back up to €3,100 each                    | [RTÉ](https://www.rte.ie/news/education/2026/0501/1571154-english-language-schools/)                                            |

<details>
<summary>More cases</summary>

- **South Korea:** The college with the 170 refused students told some of them to wait for the refund until late August ([The Korea Herald, June 2026](https://www.koreaherald.com/article/10792665)).
- **South Korea:** About 400 foreign students of one university waited for refunds of 2.8 billion won in all ([The Korea Herald, October 2026](https://www.koreaherald.com/article/10895948)).
- **France:** Some private schools return the deposit only if the student does not go to court against the refused visa ([French Senate, March 2026](https://www.senat.fr/questions/base/2026/qSEQ260307993.html)).
- **Poland:** Its embassies have no legal means to get the fee back for a student whose visa was refused ([Government of Poland](https://www.gov.pl/web/southafrica/information-about-refunding-student-fees-in-case-of-receiving-a-visa-refusal-in-order-to-start-or-continue-studies)).
- **New Zealand:** The complaints service for students counted four enquiries about a refund after a declined visa in one year ([Study Complaints, September 2026](https://www.studycomplaints.org.nz/resources/2026-report-summary)).
- **United Kingdom:** One university asks for a deposit of at least £4,000 before it issues the visa papers, and its policy is not to refund it after a refusal ([The PIE News, May 2026](https://thepienews.com/the-pie-investigates-the-real-cost-of-non-refundable-deposits)).
- **United Kingdom:** Some students said that they had not been told the refund rule ([same report](https://thepienews.com/the-pie-investigates-the-real-cost-of-non-refundable-deposits)).
- **United Kingdom:** Several agents each reported 50 to 100 open disputes after failed visa interviews ([same report](https://thepienews.com/the-pie-investigates-the-real-cost-of-non-refundable-deposits)).
- **Ireland:** A language school lost its place on the official list of approved courses after it failed to refund students whose visas were refused. It has since gone into liquidation ([The Journal, December 2026](https://www.thejournal.ie/icot-college-closure-refunds-7253157-Dec2026/)).
- **Ireland:** Five young people from Togo said that they were waiting for refunds. One of them was owed €1,950 ([RTÉ, May 2026](https://www.rte.ie/news/education/2026/0501/1571154-english-language-schools/)).

</details>

A rule alone did not bring the money back. Ireland, for example, has one: schools must keep these fees in an escrow account, money set aside until the visa answer, and refund them within 20 working days. One school told [RTÉ](https://www.rte.ie/news/education/2026/0422/1569450-english-language-schools/) that it has such an account. Its student had reported the refusal in June 2025 and was still waiting for the money on 22 April 2026, although the school said that it had been sent.

## The money flow

One refused visa. Three payments. The family is paid before the school is asked to pay.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/money-flow-dark.svg">
    <img src="docs/images/money-flow-light.svg" width="720" alt="The agency keeps money ready and pays the family 25 after a refusal, so the family goes from 0 to 25. The school, which signed the promise, repays the agency 25. The family pays an application fee of 5 to a new school and tries again.">
  </picture>
</p>

- **Visa approved?** No refund moves, and the student's First days begin.
- **Ready money running short?** The debt stays on record, and once the agency adds funds, the family can collect it.

## How ArrivalPay changes that

With ArrivalPay, the school promises the refund before the visa answer, and the family doesn't wait for the school to pay it.

1. **The school signs.** Its promise says how much it owes if the visa is refused. It doesn't lock any money.
2. **Two checkers confirm the list.** The visa office publishes its decisions as a list. No money moves until two of three checkers confirm the same one.
3. **The family gets its refund.** Its row in the list proves the refusal. The full refund, which means the whole amount the school promised, comes from the agency's ready money, as long as the ready money covers it.
4. **The school repays the agency.** It has seven days without a fee. After that, 1% is added.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/ready-money-dark.svg">
    <img src="docs/images/ready-money-light.svg" width="640" alt="The agency keeps 100 ready. After the refusal, 25 goes to the family and 75 stays ready. The school repays 25, and 100 is ready again. The family had its money 5.7 seconds after the second check.">
  </picture>
</p>

<p align="center">
  <sub>Measured on Stellar testnet on 27 December 2026, from <a href="https://stellar.expert/explorer/testnet/tx/c8ab53ef49951df7569a0a3aaa5f05d20701ce06cab1ca17bbdb75aa203cba4a">the second check</a> to <a href="https://stellar.expert/explorer/testnet/tx/25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7">the refund</a>.</sub>
</p>

## What's new, and why Stellar

The published visa decision opens the payment, and the family is paid from the agency's ready money, as long as it covers the refund. An escrow account works the other way round: the family's fee itself is set aside until the visa answer, and after a refusal it still has to be sent back.

ArrivalPay is built with this year's Stellar tools: soroban-sdk 30, Stellar CLI 30 and Varial, formerly Freighter, which signs for the family.

Why it runs on Stellar:

- **Fast and cheap:** the refund arrives in seconds, and a first-days payment costs 0.00001 XLM, Stellar's own currency.
- **One record for everyone:** school, family and agency see the same promise and the same ready money, even from three countries.
- **Money kept for the family:** once a refusal is proven, the agency can't withdraw what the family is owed ([rule](contracts/arrivalpay/src/reserve.rs), [test](contracts/arrivalpay/src/test/withdrawals.rs)).
- **One kind of money:** it pays the refund, the next application and the first tram ticket.

## Who gains what

|                                                                    | Today                                                                                                                                                                                                                                | With ArrivalPay                                                                                                                 |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/images/family.svg" width="56" alt=""><br>**Family** | Pays before the visa answer. After a refusal, it waits for the school                                                                                                                                                                | Knows its refund before the visa answer. After a refusal, it is paid from ready money                                           |
| <img src="docs/images/school.svg" width="56" alt=""><br>**School** | Asks families to pay while the visa is uncertain. If refunds come late, it can lose its place on the official list of approved courses, as [one school did](https://www.thejournal.ie/icot-college-closure-refunds-7253157-Dec2026/) | Gives families a signed promise and ties up no money. After a refusal, ready money can refund the family before the school pays |
| <img src="docs/images/agency.svg" width="56" alt=""><br>**Agency** | Has refused students whose money is stuck at a school                                                                                                                                                                                | Refunds the student and keeps them for the next application. The school owes it the amount                                      |

The agency stays in control of its ready money. With 21 days' notice it can take money back. Money for a proven refusal stays. A promise without a proven refusal is not kept back.

**Why would an agency do this?** Agencies earn when a student enrols. In a [2026 survey of US institutions](https://monitor.icef.com/2026/07/survey-provides-a-snapshot-of-agency-commission-practices-of-us-institutions/), 67% paid no commission until all tuition and fees had arrived. After a refusal, a family that has its money back can apply again with the same agency.

**What if the school never repays?** Then the loss is the agency's. That is why it sets a limit for each school. An unpaid debt keeps using up that limit, so the agency knows in advance the most it can lose with one school.

### What an agency told us, and our answer

We asked Lemon Academy Yurtdışı Eğitim, an agency that sends students to Ireland, on 29 December 2026.

- **The wait is real.** Ireland's rule is 20 working days, but it can take longer. They see it most in Ireland, and at some schools in Malta.
- **Bank details often stop a refund.** If the IBAN, name or address doesn't match, the money goes back to the school. With ArrivalPay, the refund goes straight to the account written in the promise.
- **The school fee doesn't pass through the agency.** In Ireland, the visa rules require students to pay it to the school. They pay the agency only for extra services. ArrivalPay keeps it that way: the family still pays the school, and the agency only adds ready money for refunds.
- **Ireland already has one answer.** They told us about TransferMate's escrow account: the fee waits there until the visa answer, and after a refusal it usually comes back within 15 days. ArrivalPay is for schools without such an account, and for refunds that still come late. The school locks no money, and the family is paid from the agency's ready money, as long as it covers the refund.

**Their concern:** the amounts are too large for an agency to take this risk. **Our answer** is that the agency decides how large its risk is:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/agency-talk-dark.svg">
    <img src="docs/images/agency-talk-light.svg" width="640" alt="Lemon Academy Yurtdışı Eğitim says: A very nice idea, congratulations. Agencies would not take this risk. The amounts are very large. ArrivalPay answers: The agency decides how large its risk is. Start small: it can't lose more than it puts in. Limit each school: no school can use up everything. Use it again: repaid money goes to the next family.">
  </picture>
</p>

For example, an agency that puts in €5,000 and sets a limit of €2,500 for each school can lose at most €2,500 with one school and €5,000 in all.

**We showed them how the agency limits its risk.** Their reply: “The changes you made for the large fees look positive.”

**They want to try it.** They offered to share the link in their groups and with their students, and said that they would like to support it and try it. We are staying in touch with them as it grows. [The questions and answers](docs/INTERVIEWS.md)

## Who pays

We built this model on our conversation with Lemon Academy and on published figures.

| What we learned                                                                                                                                                                                                      | What we decided                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Extra services at agencies usually cost about €100, €200 or €300 ([Lemon Academy](docs/INTERVIEWS.md))                                                                                                               | One fee of €150, inside that range                                                                  |
| Agencies worry because the amounts are very large ([Lemon Academy](docs/INTERVIEWS.md))                                                                                                                              | The agency gets the largest part, €120, and sets its own limit for each school. ArrivalPay gets €30 |
| From January to October 2026, 44% of student visa applications to Ireland were refused ([RTÉ](https://www.rte.ie/news/primetime/2026/1215/1602910-universities-warn-of-24m-hit-as-student-visa-refusal-rates-rise/)) | A refused family pays nothing: the whole €150 goes back with the refund                             |

The student pays at the start, and the fee waits until the visa answer. This is the plan for real money. On the test network, nobody pays a fee.

### Does it pay off for an agency?

With 100 students, a refund of €2,500 each, and the [44% that Ireland refused](https://www.rte.ie/news/primetime/2026/1215/1602910-universities-warn-of-24m-hit-as-student-visa-refusal-rates-rise/) from January to October 2026:

| What happens                                                       | Amount          |
| ------------------------------------------------------------------ | --------------- |
| It earns from 56 approved students                                 | €6,720          |
| It pays first for 44 refused students, and uses repaid money again | €110,000 in all |
| It breaks even when schools repay                                  | about 94%       |

The limit for each school caps what the agency can lose there. It decides which schools it trusts, and with how much. [Try your own numbers](https://arrivalpay.vercel.app/#agency-numbers)

## Try it yourself

| We say                                                    | You do                                                                                                    | You see                                                                        |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| One press shows a whole refund                            | Open [the app](https://arrivalpay.vercel.app) and press `Play it for me`. No wallet needed                | In less than a minute the family goes from 0 to 25, with a link to the payment |
| A refused visa pays the family                            | Open [the app](https://arrivalpay.vercel.app), press `Start demo` and follow the steps to `Get my refund` | 0 becomes 25, with a link to the payment                                       |
| The payments on this page are real                        | `npm run verify:evidence`                                                                                 | Every transaction, checked on Stellar in a few seconds                         |
| Anyone can check our payments                             | Open [the app](https://arrivalpay.vercel.app/#proofs) and press `Check on Stellar now`                    | Each transaction with its time, read from Stellar                              |
| Real visa lists can be read                               | `npm run list:check -- --source cz-losangeles`                                                            | Every published decision proven, no number shown                               |
| A copy of a real list can open a payment                  | `npm run replay:testnet`                                                                                  | The family goes from 0 to 25, and no real number is shown                      |
| The official list is still the one two checkers confirmed | `npm run list:witness`                                                                                    | The same fingerprint and two confirmations, and no number shown                |
| The whole story runs in one command                       | `npm run demo`                                                                                            | `RESULT: every example ended as it should.`                                    |

The commands need `npm ci` first. To sign for the family yourself, press `Use your own wallet` in the app and connect Varial, formerly Freighter.

[Watch the demo](https://arrivalpay.vercel.app/arrivalpay-demo.mp4) in 90 seconds. The first version is [on X](https://x.com/begumerklch/status/2137615963822399515).

On 31 December 2026, five people we know tried the live site, following our written steps. Four chose the refused visa, and each received the refund of 25. One chose the approved visa, and 15 from the family reached the student. [What each of them did](docs/TRIALS.md)

Two minutes, and the proof for each claim: [docs/JUDGES.md](docs/JUDGES.md)

One refund, from the promise to the next application:

| What happened                      | Proof                                                                                                                      |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| The school signs its promise of 25 | [`5d837ead…`](https://stellar.expert/explorer/testnet/tx/5d837ead407d20b3b1e73b2d9b98b4ef7af7be0b31e4a6a8ed949fb9430ed11f) |
| A second checker confirms the list | [`c8ab53ef…`](https://stellar.expert/explorer/testnet/tx/c8ab53ef49951df7569a0a3aaa5f05d20701ce06cab1ca17bbdb75aa203cba4a) |
| The family gets 25                 | [`25c9c29f…`](https://stellar.expert/explorer/testnet/tx/25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7) |
| The school repays the agency 25    | [`244a6c7a…`](https://stellar.expert/explorer/testnet/tx/244a6c7a4d2f2d943ee686c0800debff12e9f2ba0a85f425a469072eea8e0f91) |
| The family pays 5 to a new school  | [`a5710867…`](https://stellar.expert/explorer/testnet/tx/a5710867c94d26a161b6f2e7985314946eb80731d4b45dd58d4c27284a608738) |

The contract, the program on Stellar that paid this refund: [`CB3K4ZN3KW5MFJ25QL44FTODP4MHI5NALNE5EUWPPJJVTNV5NRPON2T2`](https://stellar.expert/explorer/testnet/contract/CB3K4ZN3KW5MFJ25QL44FTODP4MHI5NALNE5EUWPPJJVTNV5NRPON2T2)

## After the visa: First days

**A new country, with Stellar.** After the decision, the same money pays for what comes next. A payment link says who gets how much, and what for. In this table, one student had 15 from the family and paid for transport and a SIM card. Another student paid for housing and food.

| In the new country                                                                                           | What was paid                                        | On chain                                                                                                          |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| <img src="docs/images/family-money.svg" width="44" align="absmiddle" alt="">&nbsp; **Money from the family** | The full amount arrives                              | [15](https://stellar.expert/explorer/testnet/tx/27ddca861a67b3bec080e0a8947727929e398ca668600ce0c3a5ef9520dfa723) |
| <img src="docs/images/transport.svg" width="44" align="absmiddle" alt="">&nbsp; **Transport**                | A monthly ticket, 5 seconds later                    | [6](https://stellar.expert/explorer/testnet/tx/bf5707e8f64281e56b110e40626e749444f516e2f12ce7cf1069eba29ec17625)  |
| <img src="docs/images/sim.svg" width="44" align="absmiddle" alt="">&nbsp; **SIM&nbsp;card**                  | 30 days of data                                      | [4](https://stellar.expert/explorer/testnet/tx/e49c4460c1c1eec2816ed56521c47468f6920318f303571c7f47eee63d0df1ca)  |
| <img src="docs/images/housing.svg" width="44" align="absmiddle" alt="">&nbsp; **Housing**                    | The first night                                      | [15](https://stellar.expert/explorer/testnet/tx/70419e9a40195338c9b053b193d182250711082d3de0e79e8177ebd5be6c9835) |
| <img src="docs/images/food.svg" width="44" align="absmiddle" alt="">&nbsp; **Food**                          | Lunch                                                | [3](https://stellar.expert/explorer/testnet/tx/1ac79a976d499b1256581fe3c23305007bb5dc77ace7fa495354e5d0ef519f19)  |
| <img src="docs/images/school.svg" width="44" align="absmiddle" alt="">&nbsp; **A&nbsp;new&nbsp;school**      | After a refusal, the application fee from the refund | [5](https://stellar.expert/explorer/testnet/tx/a5710867c94d26a161b6f2e7985314946eb80731d4b45dd58d4c27284a608738)  |

<p align="center">
  <img src="docs/images/first-days.png" width="480" alt="The student's page says: You have arrived. 15 from the family, 6 for a monthly ticket and 4 for a SIM card are stamped as paid, and the student has 5 left.">
</p>

<p align="center">
  <sub>The student's page on the live site, after three payments.</sub>
</p>

## Built and working

Everything here works today, and every row has its proof.

| Works today                                                                             | Where to see it                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A refused visa opens the family's refund                                                | [25 paid](https://stellar.expert/explorer/testnet/tx/25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7)                                                                                                                                                                                                                                           |
| When ready money runs short, the debt is recorded, then paid once the agency adds funds | [Recorded](https://stellar.expert/explorer/testnet/tx/79a43f6f7d9db6d9ed9af21284cbcc172a4d6cf39a88689e9d7750e38586e870), then [paid](https://stellar.expert/explorer/testnet/tx/ef9582397e148bb5e028dd120a47ccef732028d99f55cfdd8c45dd17fc2630a6)                                                                                                                |
| A school that repays late adds 1%                                                       | [25.25 repaid](https://stellar.expert/explorer/testnet/tx/a142d481827aedd1b82f13ad6cb8a6d9a7073d25240091601ad7ca45c4296e27)                                                                                                                                                                                                                                      |
| Real decision lists are read and checked                                                | Embassy of Ireland, Ankara: [first](https://stellar.expert/explorer/testnet/tx/905ba062bb8a412284d1787e66f4297f5e4e5d936305a6ba544c50bf583d698e) and [second check](https://stellar.expert/explorer/testnet/tx/1f635191b1815f12250b9091d6f201e7ffef8ec43f2caa8c4dc8849db8a56b27)<br>Czech consulate, Los Angeles: `npm run list:check -- --source cz-losangeles` |
| Pressing `Pay` twice makes one payment                                                  | [The only payment](https://stellar.expert/explorer/testnet/tx/bf5707e8f64281e56b110e40626e749444f516e2f12ce7cf1069eba29ec17625)                                                                                                                                                                                                                                  |
| A browser wallet signs for the family                                                   | [Signed with Varial](https://stellar.expert/explorer/testnet/tx/7df2345448a5e31cdf3a86e72802f77a77959e3399d960a00d012fab24266b8b)                                                                                                                                                                                                                                |
| The same contract code also refunds in Circle's test USDC                               | [25 USDC paid](https://stellar.expert/explorer/testnet/tx/a31aa3a2e1865a4742ced67c41d426e0c32560bfaf5b11f73f6bab57fe11b76e)                                                                                                                                                                                                                                      |
| 1065 TypeScript and 93 contract tests pass                                              | [Checks on GitHub](https://github.com/nisabegum05-beep/arrivalpay-v2/actions/workflows/ci.yml)                                                                                                                                                                                                                                                                   |

**Built during the hackathon.** This repository was started on 27 December 2026, during Stellar Hacks: Full Orbit. The contract, the list readers, the refund and the website are all new. Some files come from an earlier project, ArrivalPAY. Full list: [docs/ORIGIN.md](docs/ORIGIN.md)

## What if someone cheats?

The contract refuses it, and a test shows each case.

| What someone might try               | Why it fails                                     | Test                                                                                                             |
| ------------------------------------ | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Change a decision in the list        | The proof no longer matches the confirmed list   | [Test](contracts/arrivalpay/src/test/hashing.rs#L71 "every_row_is_accepted_only_with_its_own_result")            |
| Confirm a false list alone           | Two different checkers must confirm the same one | [Test](contracts/arrivalpay/src/test/evidence.rs#L29 "a_list_needs_two_confirmations")                           |
| Make a promise in a school's name    | Only the school's own signature counts           | [Test](contracts/arrivalpay/src/test/promises.rs#L152 "only_the_signature_of_the_school_makes_a_promise")        |
| Sign after the refusal is known      | The list must start after the signature          | [Test](contracts/arrivalpay/src/test/evidence.rs#L42 "the_list_must_start_after_the_promise_was_signed")         |
| Settle the same promise twice        | A promise is settled once                        | [Test](contracts/arrivalpay/src/test/settling.rs#L149 "a_result_is_not_processed_twice")                         |
| Call a missing application refused   | Not in the list means no decision                | [Test](contracts/arrivalpay/src/test/evidence.rs#L114 "an_application_that_is_not_in_the_list_is_not_a_refusal") |
| Withdraw money that a family is owed | Money for a proven refusal stays                 | [Test](contracts/arrivalpay/src/test/withdrawals.rs#L125 "money_for_a_proven_debt_stays_in_the_reserve")         |

Two things to know: this works as long as two of the three checkers are honest, and within its limit a school can sign more than one promise for one application. [Details](docs/LIMITS.md)

## How the code is checked

- **On every push:** the contract and TypeScript tests run [on GitHub](https://github.com/nisabegum05-beep/arrivalpay-v2/actions/workflows/ci.yml).
- **More than examples:** after 1,000 random sequences of contract calls, the money added up. With the answer changed, all 1,029 real decisions were rejected.
- **The payments on this page:** `npm run verify:evidence` asks Stellar about each one.
- **The same program:** building the contract from this source gives the same Wasm hash as the contract on Stellar. GitHub checks this on every push.
- **The list itself:** GitHub's machine also downloaded the official Ankara list and got the same fingerprint. [The run](https://github.com/nisabegum05-beep/arrivalpay-v2/actions/runs/52970656391) and [its signed record](https://github.com/nisabegum05-beep/arrivalpay-v2/attestations/89395721)
- **No silent change:** nobody can upgrade the contract, not even us.

## Where this goes next

**Planned:** ArrivalPay will grow country by country. Each step starts from something that works today.

- **New countries** will need a settings file and a list reader. The same contract code has already [paid a refund](https://stellar.expert/explorer/testnet/tx/e5fc2a97df5f69af9408134a24ead02f5e5acafd05fcb8fdd7e2d5e1ca080a5f) using the decision list of a made-up third country.
- **More schools** will join through agencies, which already set a limit for each school.
- **Fees in instalments** will build on payment links, which already carry an amount and a purpose.
- **Support for the first days (planned):** a scholarship fund or a student organisation could pay a student's link for a first night or a transport ticket, and see on chain that it arrived.
- **Loading and withdrawing local money** will follow. XLM can already [be changed](https://stellar.expert/explorer/testnet/tx/e9d5e746fd0ed13c00ef5bb79e1f1902ccec4f1e79e953aacf2ae2f29b96ea21) into the test dollar.
- Next, we want to **try it with agencies** on the live site, where every step already runs.

Ireland and Czechia are our two examples. Any country whose visa office publishes its decisions can be added. Its lists need dates, and with the standard time limits each list may cover at most 14 days. First-days payments don't depend on the country. How to add a country: [docs/EXTENDING.md](docs/EXTENDING.md)

## How to run

You need Git and Node 24 or newer. No environment variables needed.

```sh
git clone https://github.com/nisabegum05-beep/arrivalpay-v2.git
cd arrivalpay-v2
npm ci
npm run demo    # the whole demo on Stellar testnet, in one command
npm run web     # the website on your computer: http://localhost:5173
npm run check   # format, lint, types and TypeScript tests
```

The contract also needs Rust, through rustup, and Stellar CLI 30.0.1:

```sh
cargo test --locked               # contract tests
stellar contract build --locked   # the contract as Wasm
```

<details>
<summary>Folders</summary>

| Folder                 | What is inside                                     |
| ---------------------- | -------------------------------------------------- |
| `contracts/arrivalpay` | The contract, written in Rust with Soroban         |
| `packages/core`        | Lists, proofs and payment links, without a network |
| `packages/stellar`     | Everything that talks to Stellar                   |
| `packages/test-world`  | Test accounts, test money and made-up lists        |
| `apps/web`             | The website                                        |
| `scripts`              | The commands                                       |
| `docs`                 | Architecture, contract, facts and limits           |

</details>

More: [how it is built](docs/ARCHITECTURE.md), [the contract](docs/CONTRACT.md), [every number with its evidence](docs/FACTS.md), [what an agency told us](docs/INTERVIEWS.md)

## About this demo

Every signature, confirmation and payment here really happens on Stellar testnet, with test money. Our test accounts play the schools, the agency, the checkers and the sellers. The refunds in this demo use example visa lists. We also read the real public lists, and a copy of one, with new numbers and dates, has moved test money. The people and the exchange rate are examples, and the late repayment uses short time limits. All limits: [docs/LIMITS.md](docs/LIMITS.md)

## License

[MIT](LICENSE). Font: Figtree, SIL Open Font License. Map: Natural Earth, public domain.
