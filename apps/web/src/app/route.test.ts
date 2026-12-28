import { expect, it } from "vitest";
import { directionBetween, pageAt, pageBeside } from "./route.ts";

it.each([
  ["/", "home"],
  ["/family", "family"],
  ["/family/", "family"],
  ["/school", "school"],
  ["/agency", "agency"],
  ["/checkers", "checkers"],
  ["/student", "student"],
  ["/start", "start"],
  ["/pay", "pay"],
  ["/somewhere", "home"],
  ["/constructor", "home"],
])("%s is the page %s", (path, page) => {
  expect(pageAt(path)).toBe(page);
});

it.each([
  ["family", "school", "forward"],
  ["school", "student", "forward"],
  ["checkers", "family", "back"],
  ["home", "family", "forward"],
  ["agency", "home", "back"],
  ["student", "pay", "forward"],
] as const)("the way from %s to %s is %s", (from, to, direction) => {
  expect(directionBetween(from, to)).toBe(direction);
});

it.each([
  ["family", undefined, "school"],
  ["school", "family", "agency"],
  ["agency", "school", "checkers"],
  ["checkers", "agency", "student"],
  ["student", "checkers", undefined],
  ["home", undefined, undefined],
  ["pay", undefined, undefined],
] as const)("%s has %s on the left and %s on the right", (page, left, right) => {
  expect(pageBeside(page, "back")).toBe(left);
  expect(pageBeside(page, "forward")).toBe(right);
});
