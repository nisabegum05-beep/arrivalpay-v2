import { SHORT_TIMES, STANDARD_TIMES } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import type { RolePage } from "../app/route.ts";
import type { Pose } from "../drawings/Mouse.tsx";
import type { FamilyState } from "../family/family-state.ts";
import { nextStep, type StepFacts, stepPose } from "./next-step.ts";

const facts: StepFacts = {
  state: "unsigned",
  isRepaid: false,
  isMoneyThere: true,
  isJourneyOver: false,
  amount: "25",
  lateGrace: STANDARD_TIMES.lateGrace,
};
const step = (change: Partial<StepFacts>) => nextStep({ ...facts, ...change });

describe("the next step of the demo", () => {
  it.each<[FamilyState, Partial<StepFacts>, string | undefined]>([
    ["unsigned", {}, "school"],
    ["signed", {}, "checkers"],
    ["one-check", {}, "checkers"],
    ["not-listed", {}, undefined],
    ["refund-ready", {}, "family"],
    ["refund-waits", {}, "family"],
    ["recorded", { isMoneyThere: false }, "agency"],
    ["recorded", { isMoneyThere: true }, "family"],
    ["paid", {}, "school"],
    ["approval-open", {}, "family"],
    ["approved", {}, "student"],
  ])("in the state %s with %o it is the turn of %s", (state, change, who) => {
    expect(step({ state, ...change }).who).toBe(who);
    expect(step({ state, ...change }).isOver).toBeFalsy();
  });

  it("ends when the school has paid the agency", () => {
    expect(step({ state: "paid", isRepaid: true })).toMatchObject({ isOver: true, who: "student" });
  });

  it("offers nothing more after the first days", () => {
    const refused = step({ state: "paid", isRepaid: true, isJourneyOver: true });
    const approved = step({ state: "approved", isJourneyOver: true });
    for (const { isOver, who } of [refused, approved])
      expect([isOver, who]).toEqual([true, undefined]);
  });

  it("leads back to the debt of the school when the refund was used first", () => {
    expect(step({ state: "paid", isJourneyOver: true })).toMatchObject({ who: "school" });
  });

  it("lets the school be late where the days of the rules are seconds", () => {
    const { who, text, todo } = step({ state: "paid", lateGrace: SHORT_TIMES.lateGrace });
    expect(who).toBe("school");
    expect(text).toMatch(/7 days without a fee are 15 seconds here/);
    expect(todo).toMatch(/wait/i);
  });

  it("says that the school owes, and never that it has paid before it did", () => {
    const { text, title } = step({ state: "paid" });
    expect(`${title} ${text}`).toMatch(/owes the agency/);
    expect(`${title} ${text}`).not.toMatch(/school (has )?paid/i);
  });
});

describe("the student beside the next step, on the page of the school", () => {
  it.each<[string, RolePage | undefined, boolean, Pose]>([
    ["is ready while the school has something to do", "school", false, "ok"],
    ["runs to the person who is next", "checkers", false, "running"],
    [
      "gives a thumbs-up when the step of the school was just confirmed",
      "checkers",
      true,
      "thumbs-up",
    ],
    ["cheers when nothing is left to do", undefined, true, "cheering"],
  ])("%s", (_, who, isDoneHere, pose) => {
    expect(stepPose(who, "school", isDoneHere)).toBe(pose);
  });
});
