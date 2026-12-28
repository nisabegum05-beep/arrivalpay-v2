import { describe, expect, it } from "vitest";
import type { FamilyState } from "../family/family-state.ts";
import { nextStep } from "./next-step.ts";

const STEPS: [FamilyState, boolean, RegExp, string | undefined][] = [
  ["unsigned", false, /play the school/, "sign"],
  ["signed", false, /play the first checker/, "checker 1"],
  ["one-check", false, /play the second checker/, "checker 2"],
  ["not-listed", false, /next list/, undefined],
  ["refund-ready", false, /Your turn/, undefined],
  ["refund-waits", false, /Your turn/, undefined],
  ["recorded", false, /agency adds money/, undefined],
  ["paid", false, /play the school again/, "repay"],
  ["paid", true, /whole way/, undefined],
  ["approval-open", false, /Your turn/, undefined],
  ["approved", false, /whole way/, undefined],
  ["ended", false, /over/, undefined],
];

describe("the next step of the demo", () => {
  it.each(STEPS)("in the state %s, repaid: %s", (state, isRepaid, title, action) => {
    const step = nextStep(state, isRepaid, "25");
    expect(step.title).toMatch(title);
    expect(step.button?.action).toBe(action);
  });

  it("offers another example only when this one is over", () => {
    const over = STEPS.filter(([state, isRepaid]) => nextStep(state, isRepaid, "25").isOver);
    expect(over.map(([state, isRepaid]) => [state, isRepaid])).toEqual([
      ["paid", true],
      ["approved", false],
      ["ended", false],
    ]);
  });

  it("says that the school owes, and never that it has paid before it did", () => {
    const { text, button } = nextStep("paid", false, "25");
    expect(text).toMatch(/owes the agency 25/);
    expect(text).toMatch(/7 days without a fee/);
    expect(button?.label).toBe("Pay the agency 25");
  });
});
