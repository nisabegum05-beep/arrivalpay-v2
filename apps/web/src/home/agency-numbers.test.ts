import { describe, expect, it } from "vitest";
import { agencyNumbers, FIRST_NUMBERS, LIMITS, wholeNumber } from "./agency-numbers.ts";

const withThese = (changed: Partial<typeof FIRST_NUMBERS>) =>
  agencyNumbers({ ...FIRST_NUMBERS, ...changed });

describe("agencyNumbers", () => {
  it("adds up the first numbers", () => {
    const { breakEven, ...sums } = agencyNumbers(FIRST_NUMBERS);
    expect(sums).toEqual({
      refused: 44,
      approved: 56,
      earns: 6_720,
      advanced: 110_000,
      lost: 5_500,
      left: 1_220,
      paidAtOnce: 10,
      waiting: 5,
      debt: 12_500,
    });
    expect(breakEven!.toFixed(1)).toBe("6.1");
  });

  it("shows a loss as less than nothing", () => {
    expect(withThese({ unpaidPercent: 10 })).toMatchObject({ lost: 11_000, left: -4_280 });
  });

  it("never loses more than the ready money", () => {
    expect(withThese({ unpaidPercent: 100 })).toMatchObject({ lost: 25_000, left: -18_280 });
  });

  it("does not let more students be refused at the same time than in all", () => {
    expect(withThese({ students: 10, sameTime: 15 })).toMatchObject({
      refused: 4,
      paidAtOnce: 4,
      waiting: 0,
      debt: 0,
    });
  });

  it.each([
    ["nobody is refused", { refusedPercent: 0 }],
    ["there are no students", { students: 0 }],
    ["a refund is nothing", { refund: 0 }],
    ["there is no ready money to lose", { readyMoney: 0 }],
    ["the ready money is less than the income", { readyMoney: 6_000 }],
  ])("has no point of breaking even when %s", (_, changed) => {
    const sums = withThese(changed);
    expect(sums.breakEven).toBeUndefined();
    expect(Object.values(sums).filter((each) => Number.isNaN(each))).toEqual([]);
  });

  it("breaks even only when everything is repaid if every student is refused", () => {
    expect(withThese({ refusedPercent: 100 })).toMatchObject({ earns: 0, breakEven: 0 });
  });

  it("lets everybody wait when there is no ready money, and nobody when a refund is nothing", () => {
    expect(withThese({ readyMoney: 0 })).toMatchObject({ paidAtOnce: 0, waiting: 15 });
    expect(withThese({ refund: 0 })).toMatchObject({ paidAtOnce: 15, waiting: 0, debt: 0 });
  });

  it("stays exact with the largest numbers", () => {
    const largest = agencyNumbers({ ...LIMITS });
    for (const sum of Object.values(largest)) expect(Number.isSafeInteger(sum ?? 0)).toBe(true);
  });
});

describe("wholeNumber", () => {
  it.each([
    ["100", 100],
    ["2,500", 2_500],
    [" 15 ", 15],
    ["4.6", 5],
    ["", 0],
    ["-5", 0],
    ["abc", 0],
    ["Infinity", 0],
    ["999999", 5_000],
  ])("reads %j as %i", (text, number) => {
    expect(wholeNumber(text, 5_000)).toBe(number);
  });
});
