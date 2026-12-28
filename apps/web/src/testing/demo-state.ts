import { STANDARD_TIMES } from "@arrivalpay/stellar";
import { EXAMPLES } from "../demo/examples.ts";
import type { Facts } from "../demo/facts.ts";
import type { DemoState } from "../demo/state.ts";
import type { DemoId } from "../examples/cards.ts";

/** What the tests of the screens share: a demo that never asks the network. */
export const UNIT = 10_000_000n;
export const HASH = "ab".repeat(32);
export const SIGNED_AT = 1_800_000_000;
const TERM_END = SIGNED_AT + 300 * 86_400;
const FAMILY = `G${"FAMILY".repeat(9)}A`;

export const signed: NonNullable<Facts["promise"]> = {
  source: "cd".repeat(32),
  family: FAMILY,
  amount: 25n * UNIT,
  signedAt: SIGNED_AT,
  termEnd: TERM_END,
  agentPaidAt: 0,
  status: "Signed",
};
/** The agency has paid the family, and the school has not paid the agency yet. */
export const paid = { ...signed, status: "OwedToAgent", agentPaidAt: SIGNED_AT + 50 } as const;
export const repaid = { ...paid, status: "Closed" } as const;

/** The list of the example, without asking a reader for it. */
export function listOf(id: DemoId): Facts["list"] {
  const { refused, approved, other } = EXAMPLES[id].list;
  return {
    id: HASH,
    data: { start: SIGNED_AT + 1, end: SIGNED_AT + 9 },
    rows: [
      { number: approved, result: "Approved" },
      { number: refused, result: "Refused" },
      { number: other, result: "Approved" },
    ],
  } as unknown as Facts["list"];
}

export function demoState(
  change: Partial<Facts> = {},
  { example = "refused", ...more }: Partial<Omit<DemoState, "example">> & { example?: DemoId } = {},
): DemoState {
  const facts: Facts = {
    promise: signed,
    asked: { family: FAMILY, amount: 25n * UNIT, termEnd: TERM_END },
    list: listOf(example),
    confirmations: 0,
    reserve: 100n * UNIT,
    school: { limit: 50n * UNIT, openTotal: 25n * UNIT },
    balances: { family: 0n, school: 100n * UNIT, agent: 0n, student: 0n },
    withdrawal: null,
    times: STANDARD_TIMES,
    now: SIGNED_AT + 60,
    ...change,
  };
  return {
    example: EXAMPLES[example],
    setup: { phase: "ready" },
    facts,
    actions: {},
    log: [{ id: "sign", hash: HASH }],
    ...more,
  };
}

/** Only the words that a person reads, without tags and attributes. */
export const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
/** The big numbers of a screen, each by the words under it. */
export const numbersOf = (html: string): Record<string, string> =>
  Object.fromEntries(
    html.split('<p class="big-number">').flatMap((part, index) => {
      const [, value = "", note] =
        /visually-hidden">([^<]*)<.*?class="soft">([^<]*)</s.exec(part) ?? [];
      return index > 0 && note ? [[note, value]] : [];
    }),
  );
/** For a call that a screen gets and a test does not use. */
export const never = () => Promise.reject(new Error("not called here"));
/** The family and the student never read a word like these. */
export const TECHNICAL_WORDS =
  /contract|soroban|hash|ledger|xlm|token|wallet|merkle|on.chain|blockchain|testnet|escrow/i;
