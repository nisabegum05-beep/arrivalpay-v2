import { expect, it } from "vitest";
import { directionTo, pageAt } from "./route.ts";

it.each([
  ["/", "home"],
  ["/family", "family"],
  ["/family/", "family"],
  ["/something-else", "home"],
])("opens %s as the page %s", (path, page) => {
  expect(pageAt(path)).toBe(page);
});

it("moves on to a later page and back to an earlier one", () => {
  expect(directionTo(0, 1)).toBe("forward");
  expect(directionTo(2, 1)).toBe("back");
});
