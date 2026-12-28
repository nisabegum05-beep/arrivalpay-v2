import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Facts } from "../demo/facts.ts";
import { EXAMPLES } from "../demo/examples.ts";
import { demoState, HASH, never, words } from "../testing/demo-state.ts";
import { CheckersScreen } from "./CheckersScreen.tsx";

function screen(change: Partial<Facts>): string {
  const calls = { confirm: never, lookAgain: never };
  return renderToStaticMarkup(<CheckersScreen demo={{ state: demoState(change), ...calls }} />);
}

it("shows the office, the day and the fingerprint of the list", () => {
  const html = words(screen({}));
  expect(html).toContain(EXAMPLES.refused.office.name);
  expect(html).toContain("Decisions of 15 Jan 2027");
  expect(html).toContain(HASH);
});

it("has nothing to confirm before the school signed", () => {
  const html = screen({ promise: null, list: null });
  expect(html).not.toContain("<button");
  expect(words(html)).not.toContain(EXAMPLES.refused.number);
});

it("lets one checker after the other confirm, and needs only two", () => {
  expect(words(screen({}))).toContain("Confirm as the first checker");
  expect(words(screen({ confirmations: 1 }))).toMatch(/Checker 1 Confirmed .*Checker 2 Is next/);
  const done = words(screen({ confirmations: 2 }));
  expect(done).toContain("Checker 3 Not needed");
  expect(done).not.toContain("Confirm as");
});
