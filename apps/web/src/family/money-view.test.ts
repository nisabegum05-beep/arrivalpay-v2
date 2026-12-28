import { expect, it } from "vitest";
import type { FamilyState } from "./family-state.ts";
import { moneyView } from "./money-view.ts";

const UNIT = 10_000_000n;
const view = (state: FamilyState, balance: bigint) => moneyView(state, balance * UNIT, 25n * UNIT);

it.each<[FamilyState, string, string | undefined]>([
  ["signed", "25", "if the visa is refused"],
  ["one-check", "25", "if the visa is refused"],
  ["not-listed", "25", "if the visa is refused"],
  ["refund-ready", "25", "ready for you"],
  ["refund-waits", "25", "what the school owes you"],
  ["recorded", "25", "what the school owes you"],
])("shows what the family would have in the state %s", (state, after, note) => {
  expect(view(state, 0n)).toEqual({ before: "0", after, note, hasArrived: false });
});

it("keeps 0 → 25 on the screen after the money has arrived", () => {
  expect(view("paid", 25n)).toEqual({
    before: "0",
    after: "25",
    note: "yours",
    hasArrived: true,
  });
});

it("counts what the family had before", () => {
  expect(view("refund-ready", 40n)).toMatchObject({ before: "40", after: "65" });
  expect(view("paid", 65n)).toMatchObject({ before: "40", after: "65" });
});

it.each<[FamilyState, bigint]>([
  ["unsigned", 0n],
  ["approval-open", 40n],
  ["approved", 40n],
  ["ended", 0n],
  // The family has already spent some of the refund.
  ["paid", 20n],
])("shows only the balance in the state %s", (state, balance) => {
  expect(view(state, balance)).toEqual({ before: String(balance), hasArrived: false });
});
