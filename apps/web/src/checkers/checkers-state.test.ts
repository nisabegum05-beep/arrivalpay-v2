import { expect, it } from "vitest";
import { checkersView } from "./checkers-state.ts";

it.each<[boolean, number, string, string | undefined]>([
  [false, 0, "No list to check yet.", undefined],
  [true, 0, "A new list is out.", "Confirm as the first checker"],
  [true, 1, "One of two checks done.", "Confirm as the second checker"],
  [true, 2, "Two checks. The list counts.", undefined],
  [true, 3, "Two checks. The list counts.", undefined],
])("list: %s, checks: %s", (hasList, confirmations, title, button) => {
  const view = checkersView(hasList, confirmations);
  expect(view.title).toBe(title);
  expect(view.button?.label).toBe(button);
});

it("says that a list from before the signature does not count", () => {
  expect(checkersView(false, 0).text).toMatch(/after that/);
});

it("asks for exactly the same list", () => {
  expect(checkersView(true, 1).text).toMatch(/exactly the same/);
});
