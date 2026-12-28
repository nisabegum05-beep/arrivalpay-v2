import { SHORT_TIMES, STANDARD_TIMES, type RefundPromise } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { type SchoolFacts, schoolView } from "./school-state.ts";

const DAY = 86_400;
const SIGNED_AT = 1_800_000_000;
const PAID_AT = SIGNED_AT + 60;
const signed: RefundPromise = {
  source: "ab".repeat(32),
  family: "G",
  amount: 250_000_000n,
  signedAt: SIGNED_AT,
  termEnd: SIGNED_AT + 300 * DAY,
  agentPaidAt: 0,
  status: "Signed",
};
const facts: SchoolFacts = {
  promise: signed,
  asked: 250_000_000n,
  isApproved: false,
  times: STANDARD_TIMES,
  now: PAID_AT + 10,
  clock: PAID_AT + 12,
};
const owed = { ...signed, status: "OwedToAgent", agentPaidAt: PAID_AT } as const;
const view = (change: Partial<SchoolFacts>) => schoolView({ ...facts, ...change });

const CASES: [string, Partial<SchoolFacts>, string, string | undefined][] = [
  ["a family asks", { promise: null }, "A family asks for your promise.", "Sign the promise"],
  ["it signed", {}, "You promised 25.", undefined],
  [
    "the refusal is recorded without money",
    { promise: { ...signed, status: "OwedToFamily" } },
    "You owe the family 25.",
    "Pay the family 25",
  ],
  ["the agency paid the family", { promise: owed }, "You owe the agency 25.", "Pay the agency 25"],
  [
    "it is late",
    { promise: owed, now: PAID_AT + 8 * DAY },
    "You owe the agency 25.25.",
    "Pay the agency 25.25",
  ],
  [
    "it has paid the agency",
    { promise: { ...owed, status: "Closed" } },
    "Paid. You owe nothing.",
    undefined,
  ],
  [
    "the visa was approved",
    { promise: { ...signed, status: "Closed" }, isApproved: true },
    "Approved. You owe nothing.",
    undefined,
  ],
  [
    "the family closed the promise",
    { promise: { ...signed, status: "Closed" } },
    "The promise is closed. You owe nothing.",
    undefined,
  ],
];

describe("what the school reads", () => {
  it.each(CASES)("when %s", (_when, change, title, button) => {
    expect(view(change).title).toBe(title);
    expect(view(change).button).toBe(button);
  });

  it("says before the signature that nothing is paid in", () => {
    expect(view({ promise: null }).text).toMatch(/pay nothing now/);
  });

  it("names the last day without a fee, and then the fee", () => {
    const { text } = view({ promise: owed });
    expect(text).toContain("22 Jan 2027");
    expect(text).toMatch(/1 %/);
  });

  it("knows its fee from the contract, not from this page", () => {
    const times = { ...STANDARD_TIMES, lateFeeBps: 250 };
    expect(view({ promise: owed, times }).text).toMatch(/2.5 %/);
  });

  const short = { promise: owed, times: SHORT_TIMES };

  it("counts seconds when the time limits are short", () => {
    expect(view({ ...short, now: PAID_AT, clock: PAID_AT + 5 }).text).toMatch(/ends in 10 seconds/);
    expect(view({ ...short, now: PAID_AT, clock: PAID_AT + 14 }).text).toMatch(
      /ends in 1 second\./,
    );
    expect(view({ ...short, now: PAID_AT + 16 }).title).toBe("You owe the agency 25.25.");
  });

  it("says what is added when it is late, and to what", () => {
    expect(view({ ...short, now: PAID_AT + 16 }).text).toMatch(/1 % is added to the 25\./);
  });

  it("counts what the school owes at this moment", () => {
    const owes = (change: Partial<SchoolFacts>) => view(change).owes;
    expect(owes({ promise: null })).toBe("0");
    expect(owes({})).toBe("0");
    expect(owes({ promise: { ...signed, status: "OwedToFamily" } })).toBe("25");
    expect(owes({ promise: owed })).toBe("25");
    expect(owes({ promise: owed, now: PAID_AT + 8 * DAY })).toBe("25.25");
    expect(owes({ promise: { ...owed, status: "Closed" } })).toBe("0");
  });

  // The signature covers the exact sum, so a payment that runs after this moment would fail.
  it("offers no payment while the seconds run, because the sum changes when they end", () => {
    expect(view({ ...short, now: PAID_AT + 5 }).button).toBeUndefined();
    expect(view({ ...short, now: PAID_AT + 16 }).button).toBe("Pay the agency 25.25");
  });

  it("is late when the chain says so, whatever the clock of this device says", () => {
    const early = view({ ...short, now: PAID_AT + 15, clock: PAID_AT + 60 });
    expect(early.state).toBe("owes-agency");
    expect(early.text).toMatch(/is ending now/);
    expect(view({ ...short, now: PAID_AT + 16, clock: PAID_AT }).state).toBe("late");
  });

  it("never says that the school has paid while it still owes", () => {
    for (const [, change] of CASES.slice(0, 5)) {
      const { title, text } = view(change);
      expect(`${title} ${text}`).not.toMatch(/you (have )?paid/i);
    }
  });
});
