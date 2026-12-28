import { STANDARD_TIMES } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { BEFORE, PARTS } from "./story.ts";

const [signing, checking, refund, repaying] = PARTS;
const DAY = 86_400;

describe("the story in four parts", () => {
  it("never makes or loses money", () => {
    const pictures = [BEFORE, ...PARTS.map(({ picture }) => picture)];
    const totals = pictures.map(({ readyMoney, family }) => readyMoney + family);
    // In the last part the school brings the 25 back.
    expect(totals).toEqual([100, 100, 100, 100, 125]);
  });

  it("moves no money before two checkers have confirmed", () => {
    for (const { picture } of [signing!, checking!]) expect(picture.family).toBe(0);
    expect(refund!.picture.checks).toBe(2);
  });

  it("says the condition where the family is paid", () => {
    expect(refund!.text).toMatch(/as long as/);
  });

  it("has the days and the fee of the contract", () => {
    const { lateGrace, lateFeeBps } = STANDARD_TIMES;
    expect([lateGrace / DAY, lateFeeBps / 100]).toEqual([7, 1]);
    expect(repaying!.text).toMatch(/seven days to pay without a fee.* 1 % is added/);
  });

  it("says that the school owes before it says that it pays", () => {
    expect(repaying!.title).toBe("The school owes the agency");
    for (const { title, text } of [checking!, refund!])
      expect(`${title} ${text}`).not.toMatch(/school (pays|has paid)/);
  });
});
