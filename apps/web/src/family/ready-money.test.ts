import type { PendingWithdrawal, PromiseStatus } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { announcedText, readyMoneyText } from "./ready-money.ts";

const UNIT = 10_000_000n;
const DAY = 86_400;
const NOW = 1_800_000_000;

describe("what the ready money has to cover", () => {
  it.each<[PromiseStatus | undefined, bigint, bigint, RegExp]>([
    [undefined, 100n, 0n, /No promise is open/],
    ["Signed", 100n, 25n, /Open promises: 25\. This money covers them/],
    ["Signed", 10n, 25n, /Open promises: 25\. This money does not cover them/],
    ["OwedToFamily", 10n, 25n, /does not cover/],
    ["OwedToAgent", 75n, 25n, /The school owes the agency 25\. /],
    ["Closed", 100n, 0n, /No promise is open/],
  ])("in the state %s with %s ready", (status, reserve, open, text) => {
    const facts = { status, reserve: reserve * UNIT, openTotal: open * UNIT, owed: open * UNIT };
    expect(readyMoneyText(facts)).toMatch(text);
  });

  it("counts the late fee of the school", () => {
    const facts = { status: "OwedToAgent", reserve: 75n * UNIT, openTotal: 25n * UNIT } as const;
    expect(readyMoneyText({ ...facts, owed: 252_500_000n })).toMatch(/owes the agency 25\.25\. /);
  });
});

describe("what the agency has announced to take out", () => {
  const announced: PendingWithdrawal = {
    amount: 50n * UNIT,
    announcedAt: NOW,
    earliest: NOW + 21 * DAY,
    latest: NOW + 28 * DAY,
    state: "waiting",
  };

  it.each(["waiting", "open"] as const)("is there for the family while it is %s", (state) => {
    const text = announcedText({ ...announced, state });
    expect(text).toMatch(
      /The agency has announced to take out 50, from 5 Feb 2027 to 12 Feb 2027\./,
    );
    expect(text).toMatch(
      /Money for a proven refusal stays\. A promise without a proven refusal is not kept back\.$/,
    );
  });

  it("is gone when it can no longer be used", () => {
    expect(announcedText({ ...announced, state: "over" })).toBeUndefined();
    expect(announcedText(null)).toBeUndefined();
  });
});
