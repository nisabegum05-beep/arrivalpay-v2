import { expect, it } from "vitest";
import { listPeriod } from "./period.ts";

it("includes the whole last day, so that the end is the next midnight in UTC", () => {
  expect(listPeriod("2026-06-13", "2026-06-20")).toEqual({ start: 1781308800, end: 1782000000 });
  expect(listPeriod("2027-02-28", "2027-02-28")).toEqual({ start: 1803772800, end: 1803859200 });
});

it.each(["2027-02-30", "13.06.2026", "2026-6-13", ""])("rejects the day %j", (day) => {
  expect(() => listPeriod(day, "2027-03-01")).toThrow(/YYYY-MM-DD/);
});

it("rejects a last day before the first", () => {
  expect(() => listPeriod("2026-06-20", "2026-06-13")).toThrow(/before/);
});
