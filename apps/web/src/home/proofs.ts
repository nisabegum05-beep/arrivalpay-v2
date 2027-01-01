type Step = [what: string, hash: string];

/** Written out here: the Stellar code that knows it would make the first page slow. */
export const transactionPage = (hash: string) =>
  `https://stellar.expert/explorer/testnet/tx/${hash}`;

/** Puts the contract that stays on the network. */
export const CONTRACT = "30d6828be723ae65dca2464ecc45fefc72dd840cba09c3d19ec23295a2633645";

export const CODE = "https://github.com/nisabegum05-beep/arrivalpay-v2";

/**
 * Lists that visa offices published, one of each example country. "The lasting contract", "Official lists"
 * and "A copy of a real list" in docs/FACTS.md have the evidence.
 */
export const REAL_LISTS: { office: string; text: string; links: [what: string, page: string][] }[] =
  [
    {
      office: "Embassy of Ireland, Ankara",
      text: "224 decisions from 13 to 20 June 2026. The fingerprint of this list is in the contract that stays online, confirmed twice. A copy of it, with new numbers and dates, opened a payment of 25 test dollars.",
      links: [
        [
          "First check",
          transactionPage("905ba062bb8a412284d1787e66f4297f5e4e5d936305a6ba544c50bf583d698e"),
        ],
        [
          "Second check",
          transactionPage("1f635191b1815f12250b9091d6f201e7ffef8ec43f2caa8c4dc8849db8a56b27"),
        ],
        [
          "Payment from the copy",
          transactionPage("36c81fc4be908f03212f487d3d0ae832d1e9f5d4405614699592c67042e2a513"),
        ],
      ],
    },
    {
      office: "Czech consulate, Los Angeles",
      text: "745 decisions on 29 December 2026. Our code reads this list from the official pages and checks it.",
      links: [
        [
          "Official pages",
          "https://mzv.gov.cz/losangeles/en/visa_information/approved_visa/index.html",
        ],
      ],
    },
  ];

/** From the one run of the demo in docs/FACTS.md. proofs.test.ts compares them. */
export const PROOFS: { title: string; steps: Step[] }[] = [
  {
    title: "The visa is refused",
    steps: [
      [
        "The school promises 25",
        "5d837ead407d20b3b1e73b2d9b98b4ef7af7be0b31e4a6a8ed949fb9430ed11f",
      ],
      [
        "The first checker confirms the list",
        "284637ea13d4ee4becbcde82dc1a8a9c8b759b03a7c81048088ee709d8b9ced6",
      ],
      [
        "The second checker confirms it, too",
        "c8ab53ef49951df7569a0a3aaa5f05d20701ce06cab1ca17bbdb75aa203cba4a",
      ],
      ["The family is paid 25", "25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7"],
      [
        "The school pays the agency 25",
        "244a6c7a4d2f2d943ee686c0800debff12e9f2ba0a85f425a469072eea8e0f91",
      ],
      [
        "The family pays a new school from the refund",
        "a5710867c94d26a161b6f2e7985314946eb80731d4b45dd58d4c27284a608738",
      ],
    ],
  },
  {
    title: "The visa is approved",
    steps: [
      [
        "The promise closes, and no money moves",
        "a4ee9f12a237f0f730db2aa9586f39a04585c604d0531f0816a9d6fac7a26ba2",
      ],
      [
        "The family sends 15 to the student",
        "27ddca861a67b3bec080e0a8947727929e398ca668600ce0c3a5ef9520dfa723",
      ],
      [
        "The student pays for a ticket",
        "bf5707e8f64281e56b110e40626e749444f516e2f12ce7cf1069eba29ec17625",
      ],
      [
        "The student pays for a SIM card",
        "e49c4460c1c1eec2816ed56521c47468f6920318f303571c7f47eee63d0df1ca",
      ],
    ],
  },
  {
    title: "Something goes wrong",
    steps: [
      [
        "The ready money is too low: the refusal is recorded",
        "79a43f6f7d9db6d9ed9af21284cbcc172a4d6cf39a88689e9d7750e38586e870",
      ],
      ["The agency adds 90", "b13e1cda55c297caf2e213457636bd59448c6d788039f4c50a13b37a09a99e61"],
      [
        "Now the family is paid",
        "ef9582397e148bb5e028dd120a47ccef732028d99f55cfdd8c45dd17fc2630a6",
      ],
      [
        "Another school pays late, with 1 % more",
        "a142d481827aedd1b82f13ad6cb8a6d9a7073d25240091601ad7ca45c4296e27",
      ],
    ],
  },
];

const isTransaction = (page: string) => page.startsWith(transactionPage(""));
export const transactionOf = (page: string) => page.slice(transactionPage("").length);

/** Every transaction that this part of the page links to. */
export const TRANSACTIONS = [
  ...PROOFS.flatMap(({ steps }) => steps.map(([, hash]) => hash)),
  ...REAL_LISTS.flatMap(({ links }) => links.map(([, page]) => page))
    .filter(isTransaction)
    .map(transactionOf),
  CONTRACT,
];
