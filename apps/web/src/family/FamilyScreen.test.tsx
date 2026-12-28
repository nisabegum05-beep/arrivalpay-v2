import { STANDARD_TIMES } from "@arrivalpay/stellar";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ActionState } from "../demo/action.ts";
import { EXAMPLES } from "../demo/examples.ts";
import type { Facts } from "../demo/facts.ts";
import type { DemoState } from "../demo/state.ts";
import { FamilyScreen } from "./FamilyScreen.tsx";

const UNIT = 10_000_000n;
const HASH = "ab".repeat(32);
const SIGNED_AT = 1_800_000_000;
const signed: NonNullable<Facts["promise"]> = {
  source: "cd".repeat(32),
  family: "GFAMILY",
  amount: 25n * UNIT,
  signedAt: SIGNED_AT,
  termEnd: SIGNED_AT + 300 * 86_400,
  agentPaidAt: 0,
  status: "Signed",
};
const list = (id: "refused" | "approved") =>
  ({
    id: HASH,
    rows: [{ number: EXAMPLES[id].number, result: id === "refused" ? "Refused" : "Approved" }],
  }) as unknown as Facts["list"];

function facts(change: Partial<Facts> = {}): Facts {
  return {
    promise: signed,
    list: list("refused"),
    confirmations: 0,
    reserve: 100n * UNIT,
    school: { limit: 50n * UNIT, openTotal: 25n * UNIT },
    balances: { family: 0n, school: 100n * UNIT, agent: 0n },
    times: STANDARD_TIMES,
    now: SIGNED_AT + 60,
    ...change,
  };
}

function screen(change: Partial<Facts>, more: Partial<DemoState> = {}): string {
  const state: DemoState = {
    example: EXAMPLES.refused,
    setup: { phase: "ready" },
    facts: facts(change),
    actions: {},
    log: [{ id: "sign", hash: HASH }],
    ...more,
  };
  const never = () => Promise.reject(new Error("not called here"));
  const calls = { claim: never, release: never, lookAgain: never };
  return renderToStaticMarkup(<FamilyScreen demo={{ state, ...calls }} />);
}
/** Only the words that a person reads, without tags and attributes. */
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

const paid = { ...signed, status: "OwedToAgent", agentPaidAt: SIGNED_AT + 50 } as const;
const STATES: [string, Partial<Facts>, Partial<DemoState>?][] = [
  ["unsigned", { promise: null, list: null }],
  ["signed", {}],
  ["one check", { confirmations: 1 }],
  ["not listed", { confirmations: 2, list: { id: HASH, rows: [] } as unknown as Facts["list"] }],
  ["refund ready", { confirmations: 2 }],
  ["refund waits", { confirmations: 2, reserve: 0n }],
  ["recorded", { confirmations: 2, reserve: 0n, promise: { ...signed, status: "OwedToFamily" } }],
  [
    "paid",
    { confirmations: 2, promise: paid, balances: { family: 25n * UNIT, school: 0n, agent: 0n } },
  ],
  ["approval open", { confirmations: 2, list: list("approved") }, { example: EXAMPLES.approved }],
  [
    "approved",
    { confirmations: 2, list: list("approved"), promise: { ...signed, status: "Closed" } },
    { example: EXAMPLES.approved },
  ],
  ["ended", { promise: { ...signed, status: "Closed" } }],
];

describe("the screen of the family", () => {
  it.each(STATES)("has no technical word in the state %s", (_, change, more) => {
    expect(words(screen(change, more))).not.toMatch(
      /contract|soroban|hash|ledger|xlm|token|wallet|merkle|on.chain|blockchain|testnet|escrow/i,
    );
  });

  it("offers the refund with the note that the number becomes public", () => {
    const html = words(screen({ confirmations: 2 }));
    expect(html).toContain("Refused. Your refund is ready.");
    expect(html).toContain("Get my refund");
    expect(html).toMatch(/application number becomes public/);
  });

  it("does not offer the bank refund before the decision", () => {
    expect(words(screen({ confirmations: 1 }))).not.toMatch(/by bank/);
    expect(words(screen({ confirmations: 2 }))).toMatch(/by bank/);
  });

  it("shows 0 → 25 and nothing to press once the money is there", () => {
    const html = screen(STATES[7]![1]);
    expect(words(html)).toContain("You received 25. Nothing to pay back.");
    expect(html).not.toContain("<button");
  });

  it("stamps the promise with a word, not only with a colour", () => {
    expect(screen({ confirmations: 2 })).toMatch(/<title>Refused<\/title>/);
    expect(screen({ confirmations: 1 })).not.toMatch(/<title>Refused<\/title>/);
    expect(screen(STATES[8]![1], STATES[8]![2])).toMatch(/<title>Approved<\/title>/);
  });

  it("offers no new payment while the result of one is not known", () => {
    const claim: ActionState = { phase: "unknown", hash: HASH, message: "Not confirmed yet." };
    const html = screen({ confirmations: 2 }, { actions: { claim } });
    expect(words(html)).toContain("Not confirmed yet.");
    expect(words(html)).toContain("Look again");
    expect(words(html)).not.toContain("Get my refund");
    expect(html).toContain(HASH);
  });

  it("shows why it failed and lets the family try again", () => {
    const claim: ActionState = { phase: "failed", message: "Nothing changed." };
    const html = words(screen({ confirmations: 2 }, { actions: { claim } }));
    expect(html).toContain("Nothing changed.");
    expect(html).toContain("Get my refund");
  });
});
