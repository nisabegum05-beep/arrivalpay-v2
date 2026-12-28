import { expect, it } from "vitest";
import { isLate, repayment } from "./repayment.ts";
import { STANDARD_TIMES } from "./times.ts";

const PAID_AT = 1_800_000_000;
const GRACE = STANDARD_TIMES.lateGrace;
const debt = { amount: 250_000_000n, agentPaidAt: PAID_AT };

it("adds nothing until the last second without a fee has passed", () => {
  for (const now of [PAID_AT, PAID_AT + GRACE]) {
    expect(isLate(debt, STANDARD_TIMES, now)).toBe(false);
    expect(repayment(debt, STANDARD_TIMES, now)).toBe(250_000_000n);
  }
});

it("adds the fee from the next second on, and it does not grow", () => {
  for (const now of [PAID_AT + GRACE + 1, PAID_AT + 100 * GRACE]) {
    expect(isLate(debt, STANDARD_TIMES, now)).toBe(true);
    expect(repayment(debt, STANDARD_TIMES, now)).toBe(252_500_000n);
  }
});

it("takes the fee from the rules of the contract", () => {
  const times = { ...STANDARD_TIMES, lateFeeBps: 250 };
  expect(repayment(debt, times, PAID_AT + GRACE + 1)).toBe(256_250_000n);
});
