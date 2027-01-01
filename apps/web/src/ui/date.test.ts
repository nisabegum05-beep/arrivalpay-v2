import { expect, it } from "vitest";
import { dayOf, exactMomentOf, lengthOf, momentOf } from "./date.ts";

it("shows a moment on the chain as a day, or with its time", () => {
  expect(dayOf(1_800_000_000)).toBe("15 Jan 2027");
  expect(momentOf(1_800_000_000)).toBe("15 Jan 2027, 08:00 UTC");
  expect(exactMomentOf(1_800_000_005)).toBe("15 Jan 2027, 08:00:05 UTC");
});

it.each([
  [7 * 86_400, "7 days"],
  [86_400, "1 day"],
  [15, "15 seconds"],
  [1, "1 second"],
])("says how long %i seconds are", (seconds, text) => {
  expect(lengthOf(seconds)).toBe(text);
});
