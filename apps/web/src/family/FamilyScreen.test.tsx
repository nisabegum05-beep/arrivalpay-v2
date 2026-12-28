import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ActionState } from "../demo/action.ts";
import type { Facts } from "../demo/facts.ts";
import {
  demoState,
  HASH,
  listOf,
  never,
  paid,
  signed,
  TECHNICAL_WORDS,
  UNIT,
  words,
} from "../testing/demo-state.ts";
import { FamilyScreen } from "./FamilyScreen.tsx";

type More = Parameters<typeof demoState>[1];
function screen(change: Partial<Facts>, more?: More): string {
  const calls = { settle: never, release: never, lookAgain: never };
  return renderToStaticMarkup(<FamilyScreen demo={{ state: demoState(change, more), ...calls }} />);
}

const APPROVED = { example: "approved" } as const;
const STATES: [string, Partial<Facts>, More?][] = [
  ["unsigned", { promise: null, list: null }],
  ["signed", {}],
  ["one check", { confirmations: 1 }],
  ["not listed", { confirmations: 2, list: { ...listOf("refused")!, rows: [] } }],
  ["refund ready", { confirmations: 2 }],
  ["refund waits", { confirmations: 2, reserve: 0n }],
  ["recorded", { confirmations: 2, reserve: 0n, promise: { ...signed, status: "OwedToFamily" } }],
  [
    "paid",
    {
      confirmations: 2,
      promise: paid,
      balances: { family: 25n * UNIT, school: 0n, agent: 0n, student: 0n },
    },
  ],
  ["approval open", { confirmations: 2 }, APPROVED],
  ["approved", { confirmations: 2, promise: { ...signed, status: "Closed" } }, APPROVED],
  ["ended", { promise: { ...signed, status: "Closed" } }],
];

describe("the screen of the family", () => {
  it.each(STATES)("has no technical word in the state %s", (_, change, more) => {
    expect(words(screen(change, more))).not.toMatch(TECHNICAL_WORDS);
  });

  it("offers the refund with the note that the number becomes public", () => {
    const html = words(screen({ confirmations: 2 }));
    expect(html).toContain("Refused. Your refund is ready.");
    expect(html).toContain("Get my refund");
    expect(html).toMatch(/application number becomes public/);
  });

  it("does not offer the bank refund before the decision, or after an approval", () => {
    expect(words(screen({ confirmations: 1 }))).not.toMatch(/by bank/);
    expect(words(screen({ confirmations: 2 }, APPROVED))).not.toMatch(/by bank/);
    expect(words(screen({ confirmations: 2 }))).toContain("The school paid me by bank");
  });

  it("asks a second time before the bank refund ends the promise", () => {
    expect(words(screen({ confirmations: 2 }))).not.toMatch(/Yes, I got 25 by bank/);
  });

  it("shows on the promise that the account belongs to the wallet of the visitor", () => {
    expect(screen({}, { wallet: signed.family })).toContain(signed.family);
    expect(screen({})).not.toContain(signed.family);
  });

  it("shows 0 → 25 and nothing to press once the money is there", () => {
    const html = screen(STATES[7]![1]);
    expect(words(html)).toContain("You received 25. Nothing to pay back.");
    expect(html).not.toContain("<button");
  });

  it("links the transaction that paid the refund, also after the page was loaded again", () => {
    const refund = "12".repeat(32);
    const log = [...demoState().log, { id: "claim" as const, hash: refund }];
    const html = screen(STATES[7]![1], { log });
    expect(html).toMatch(
      new RegExp(`<a href="[^"]*/testnet/tx/${refund}"[^>]*>Proof of this refund`),
    );
  });

  it("offers no proof before there is a refund", () => {
    for (const [name, change, more] of STATES.filter(([name]) => name !== "paid"))
      expect(screen(change, more), name).not.toContain("Proof of this refund");
  });

  it("shows how much ready money there is, and what is promised from it", () => {
    const html = words(screen({ reserve: 60n * UNIT }));
    expect(html).toMatch(/The agency keeps it for refunds\. 60 .*Open promises: 25/);
  });

  it("shows what the agency has announced to take out", () => {
    const [announcedAt, day] = [signed.signedAt, 86_400];
    const [earliest, latest] = [announcedAt + 21 * day, announcedAt + 28 * day];
    const withdrawal = {
      amount: 50n * UNIT,
      announcedAt,
      earliest,
      latest,
      state: "waiting",
    } as const;
    expect(words(screen({ withdrawal }))).toContain("The agency has announced to take out 50,");
    expect(words(screen({}))).not.toMatch(/announced/);
  });

  it("stamps the promise with a word, not only with a colour", () => {
    expect(screen({ confirmations: 2 })).toMatch(/<title>Refused<\/title>/);
    expect(screen({ confirmations: 1 })).not.toMatch(/<title>Refused<\/title>/);
    expect(screen(STATES[8]![1], STATES[8]![2])).toMatch(/<title>Approved<\/title>/);
  });

  it.each([
    ["crawls while the ready money is too low", "refund waits", "crawling"],
    ["still crawls after the refusal was recorded", "recorded", "crawling"],
    ["cheers when the refund is there", "paid", "cheering"],
    ["gives a thumbs-up when the closing of the promise is confirmed", "approved", "thumbs-up"],
  ])("shows a student who %s", (_, state, pose) => {
    const [, change, more] = STATES.find(([name]) => name === state)!;
    expect(screen(change, more)).toContain(`class="doodle ${pose}"`);
  });

  it("lets nobody crawl for a refund that can be had now", () => {
    const html = screen({ confirmations: 2, promise: { ...signed, status: "OwedToFamily" } });
    expect(words(html)).toContain("Get my refund");
    expect(html).toContain('class="doodle ok"');
  });

  it("offers no new payment while the result of one is not known", () => {
    const claim: ActionState = { phase: "unknown", hash: HASH, message: "Not confirmed yet." };
    const html = screen({ confirmations: 2 }, { actions: { claim } });
    expect(words(html)).toContain("Not confirmed yet.");
    expect(words(html)).toContain("Look again");
    expect(words(html)).not.toContain("Get my refund");
    expect(html).toContain(HASH);
  });

  it("offers no refund while it is not known whether the bank refund ended the promise", () => {
    const release: ActionState = { phase: "unknown", hash: HASH, message: "Not confirmed yet." };
    const html = words(screen({ confirmations: 2 }, { actions: { release } }));
    expect(html).toContain("Look again");
    expect(html).not.toContain("Get my refund");
  });

  it("shows why it failed and lets the family try again", () => {
    const claim: ActionState = { phase: "failed", message: "Nothing changed." };
    const html = words(screen({ confirmations: 2 }, { actions: { claim } }));
    expect(html).toContain("Nothing changed.");
    expect(html).toContain("Get my refund");
  });
});
