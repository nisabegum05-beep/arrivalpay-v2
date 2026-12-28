import { STANDARD_TIMES, type RefundPromise } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { type FamilyFacts, familyState, familySteps, familyView } from "./family-state.ts";

const SIGNED_AT = 1_800_000_000;
const TERM_END = SIGNED_AT + 300 * 86_400;
const promise: RefundPromise = {
  source: "ab".repeat(32),
  family: "G",
  amount: 250_000_000n,
  signedAt: SIGNED_AT,
  termEnd: TERM_END,
  agentPaidAt: 0,
  status: "Signed",
};
const facts: FamilyFacts = {
  promise,
  confirmations: 0,
  decision: "Refused",
  reserve: 1_000_000_000n,
  claimWindow: STANDARD_TIMES.claimWindow,
  lateGrace: STANDARD_TIMES.lateGrace,
  now: SIGNED_AT + 60,
};
const paidAt = SIGNED_AT + 40;

const CASES: [string, Partial<FamilyFacts>, string][] = [
  ["the school has not signed", { promise: null }, "The school has not signed yet."],
  [
    "the school signed",
    { confirmations: 0 },
    "The school signed: it owes you 25 if the visa is refused.",
  ],
  ["one checker confirmed", { confirmations: 1 }, "One of two checks done."],
  [
    "the application is not in the list",
    { confirmations: 2, decision: "NotListed" },
    "Not on this list yet.",
  ],
  ["it is refused", { confirmations: 2 }, "Refused. Your refund is ready."],
  [
    "it is refused, but the reserve is too low",
    { confirmations: 2, reserve: 249_999_999n },
    "Refused. The ready money is too low right now.",
  ],
  [
    "the refund arrived",
    { confirmations: 2, promise: { ...promise, status: "OwedToAgent", agentPaidAt: paidAt } },
    "You received 25. Nothing to pay back.",
  ],
  [
    "the school repaid the agency later",
    { confirmations: 2, promise: { ...promise, status: "Closed", agentPaidAt: paidAt } },
    "You received 25. Nothing to pay back.",
  ],
  [
    "the refusal is recorded without a payment",
    { confirmations: 2, promise: { ...promise, status: "OwedToFamily" } },
    "Refusal recorded. The school owes you 25.",
  ],
  [
    "it is approved and nobody recorded it yet",
    { confirmations: 2, decision: "Approved" },
    "Approved. No refund is needed.",
  ],
  [
    "it is approved",
    { confirmations: 2, decision: "Approved", promise: { ...promise, status: "Closed" } },
    "Approved. The promise is closed.",
  ],
  [
    "the money came by bank",
    { confirmations: 2, promise: { ...promise, status: "Closed" } },
    "This promise has ended.",
  ],
  [
    "it is too late to prove a refusal",
    { now: TERM_END + STANDARD_TIMES.claimWindow + 1 },
    "This promise has ended.",
  ],
];

const viewOf = (change: Partial<FamilyFacts>) => familyView({ ...facts, ...change });

describe("what the family reads", () => {
  it.each(CASES)("when %s", (_when, change, title) => {
    expect(viewOf(change).title).toBe(title);
  });

  it("says that a missing application is not a refusal", () => {
    expect(viewOf({ confirmations: 2, decision: "NotListed" }).text).toMatch(/not a refusal/i);
  });

  it("never calls a list with one check a decision", () => {
    const { title, text } = viewOf({ confirmations: 1 });
    expect(`${title} ${text}`).not.toMatch(/refused|approved/i);
  });

  it("shows cents only when there are any", () => {
    const owed = { ...promise, amount: 252_500_000n };
    expect(viewOf({ promise: owed }).title).toContain("owes you 25.25 if");
  });

  it("uses no technical words", () => {
    for (const [, change] of CASES) {
      const { title, text } = viewOf(change);
      expect(`${title} ${text}`).not.toMatch(/contract|settle|wallet|on.chain|reserve|merkle/i);
    }
  });
});

describe("what the family can do", () => {
  const actionsAt = (change: Partial<FamilyFacts>) => {
    const { main, canReportBankRefund } = viewOf(change);
    return [main, canReportBankRefund];
  };

  it("asks for the money only after the second check", () => {
    expect(actionsAt({ confirmations: 1 })).toEqual([undefined, false]);
    expect(actionsAt({ confirmations: 2 })).toEqual(["claim", true]);
  });

  it("records the refusal when the money is not there yet", () => {
    expect(actionsAt({ confirmations: 2, reserve: 0n })).toEqual(["record", true]);
  });

  it("closes the promise after an approval, without a word about the bank", () => {
    expect(actionsAt({ confirmations: 2, decision: "Approved" })).toEqual(["close", false]);
  });

  it("tries again after a recorded refusal once the money is there", () => {
    const recorded = { confirmations: 2, promise: { ...promise, status: "OwedToFamily" as const } };
    expect(actionsAt(recorded)).toEqual(["claim", true]);
    expect(actionsAt({ ...recorded, reserve: 0n })).toEqual([undefined, true]);
  });

  it("cannot say that the bank paid before the decision or after the refund", () => {
    const paid = { ...promise, status: "OwedToAgent" as const, agentPaidAt: paidAt };
    const states = [{}, { confirmations: 1 }, { confirmations: 2, decision: "NotListed" as const }];
    for (const change of [...states, { confirmations: 2, promise: paid }])
      expect(viewOf(change).canReportBankRefund).toBe(false);
  });
});

describe("the four steps", () => {
  const marks = (change: Partial<FamilyFacts>) =>
    familySteps({ ...facts, ...change }).map(({ mark }) => mark);

  it.each<[string, Partial<FamilyFacts>, string]>([
    ["nothing is signed", { promise: null }, "now next next next"],
    ["the school signed", {}, "done now next next"],
    ["one check is done", { confirmations: 1 }, "done now next next"],
    ["the refund is ready", { confirmations: 2 }, "done done now next"],
    [
      "the family has its money",
      { confirmations: 2, promise: { ...promise, status: "OwedToAgent", agentPaidAt: paidAt } },
      "done done done now",
    ],
    [
      "the school repaid",
      { confirmations: 2, promise: { ...promise, status: "Closed", agentPaidAt: paidAt } },
      "done done done done",
    ],
  ])("when %s", (_when, change, expected) => {
    expect(marks(change).join(" ")).toBe(expected);
  });

  it("says how long the school has without a fee, from the rules of this contract", () => {
    const note = (lateGrace: number) => familySteps({ ...facts, lateGrace }).at(-1)!.note;
    expect(note(STANDARD_TIMES.lateGrace)).toBe("7 days without a fee");
    expect(note(15)).toBe("15 seconds without a fee");
  });

  it("says what the school really paid back, with a late fee", () => {
    const promiseOver = { ...promise, status: "Closed" as const, agentPaidAt: paidAt };
    const title = (repaid?: bigint) =>
      familySteps({ ...facts, confirmations: 2, promise: promiseOver }, repaid).at(-1)!.title;
    expect(title(250_000_000n)).toBe("The school repaid 25");
    expect(title(252_500_000n)).toBe("The school repaid 25.25");
    // A tab that did not see the payment does not guess.
    expect(title()).toBe("The school has repaid it");
  });

  it("does not promise money after an approval", () => {
    const steps = familySteps({ ...facts, confirmations: 2, decision: "Approved" });
    expect(steps.map(({ title }) => title).join(" ")).not.toMatch(/→|repay/i);
  });
});

it("names each state once", () => {
  const states = CASES.map(([, change]) => familyState({ ...facts, ...change }));
  expect(new Set(states).size).toBe(11);
});
