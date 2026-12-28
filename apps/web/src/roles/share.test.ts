import { expect, it } from "vitest";
import { shareOf } from "./share.ts";

it.each([
  [25n, 100n, 25],
  [0n, 100n, 0],
  [130n, 100n, 100],
  [5n, 0n, 0],
])("%i of %i fills %i percent", (part, whole, percent) => {
  expect(shareOf(part, whole)).toBe(percent);
});
