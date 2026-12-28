import { SHORT_TIMES } from "@arrivalpay/stellar";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Facts } from "../demo/facts.ts";
import {
  demoState,
  HASH,
  never,
  numbersOf,
  paid,
  repaid,
  signed,
  UNIT,
  words,
} from "../testing/demo-state.ts";
import { SchoolScreen } from "./SchoolScreen.tsx";

function screen(change: Partial<Facts>, more?: Parameters<typeof demoState>[1]): string {
  const calls = { sign: never, repay: never, lookAgain: never, readClock: never };
  return renderToStaticMarkup(<SchoolScreen demo={{ state: demoState(change, more), ...calls }} />);
}

it("shows amount, last day and account of the family before the school signs", () => {
  const html = words(screen({ promise: null, list: null }));
  expect(html).toContain("Sign the promise");
  expect(html).toContain("Not signed yet");
  expect(html).toMatch(/25 back to the family if the visa is refused/);
  expect(html).toContain("11 Nov 2027");
  expect(html).toContain(signed.family);
});

it("offers no button while nothing has to be signed or paid", () => {
  expect(screen({})).not.toContain("<button");
  expect(screen({ promise: repaid })).not.toContain("<button");
});

it("says how much the school can still promise", () => {
  const school = { limit: 50n * UNIT, openTotal: 25n * UNIT };
  expect(words(screen({ school }))).toMatch(/up to 50 in all\. 25 /);
  expect(words(screen({ school }))).toMatch(/Open now: 25/);
});

it("offers to pay the agency after a refund, and never says that it was paid", () => {
  const html = screen({ confirmations: 2, promise: paid });
  expect(words(html)).toContain("Pay the agency 25");
  expect(numbersOf(html)).toEqual({ "you owe now": "25", "you have": "100" });
  expect(words(html)).not.toMatch(/Paid\. You owe nothing/);
});

it("shows the late fee in what is owed, in the words and in the number", () => {
  const html = screen(
    { confirmations: 2, promise: paid, times: SHORT_TIMES, now: paid.agentPaidAt + 16 },
    { example: "late" },
  );
  expect(numbersOf(html)).toEqual({ "you owe now": "25.25", "you have": "100" });
  expect(words(html)).toContain("Pay the agency 25.25");
});

it("shows after the payment what was paid in all", () => {
  const log = [{ id: "repay" as const, hash: HASH, paid: "252500000" }];
  expect(words(screen({ confirmations: 2, promise: repaid }, { log }))).toContain(
    "The school repaid 25.25",
  );
});

it("owes nothing while no refund was needed", () => {
  expect(numbersOf(screen({}))).toEqual({ "you owe now": "0", "you have": "100" });
});

it("labels the example whose days are seconds", () => {
  expect(words(screen({}, { example: "late" }))).toContain("Short time limits");
  expect(words(screen({}))).not.toContain("Short time limits");
});
