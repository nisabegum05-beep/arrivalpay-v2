import { expect, it } from "vitest";
import { directionTo, pageAt } from "./route.ts";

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

it("goes back when the visitor uses the back button", () => {
  expect(directionTo(3, 2)).toBe("back");
  expect(directionTo(2, 3)).toBe("forward");
});
