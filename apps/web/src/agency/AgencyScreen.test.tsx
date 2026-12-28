import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Facts } from "../demo/facts.ts";
import {
  demoState,
  never,
  numbersOf,
  paid,
  SIGNED_AT,
  UNIT,
  words,
} from "../testing/demo-state.ts";
import { AgencyScreen } from "./AgencyScreen.tsx";

const DAY = 86_400;

function screen(change: Partial<Facts>, more?: Parameters<typeof demoState>[1]): string {
  const calls = { addMoney: never, announceWithdrawal: never, lookAgain: never };
  return renderToStaticMarkup(<AgencyScreen demo={{ state: demoState(change, more), ...calls }} />);
}

it("always shows the open promises beside the ready money", () => {
  const numbers = numbersOf(screen({}));
  expect(numbers).toEqual({ "ready for refunds": "100", "promised to families": "25" });
});

it("counts a debt of the school as owed, and no longer as promised", () => {
  const html = screen({ promise: paid, reserve: 75n * UNIT });
  expect(numbersOf(html)).toEqual({ "ready for refunds": "75", "promised to families": "0" });
  expect(words(html)).toMatch(/Demo school 50 25 25/);
});

it("counts the late fee as owed, and not as promised", () => {
  const late = { promise: paid, reserve: 75n * UNIT, now: paid.agentPaidAt + 8 * DAY };
  expect(numbersOf(screen(late))).toEqual({
    "ready for refunds": "75",
    "promised to families": "0",
  });
  expect(words(screen(late))).toMatch(/Demo school 50 25 25\.25/);
});

it("offers to add money only when the ready money is too low", () => {
  const balances = { family: 0n, school: 100n * UNIT, agent: 90n * UNIT, student: 0n };
  expect(words(screen({ balances, reserve: 10n * UNIT }))).toContain("Add 90");
  expect(words(screen({ balances }))).not.toMatch(/Add /);
});

it("announces before it takes money out, and shows the days", () => {
  expect(words(screen({}))).toContain("Announce 50");
  const withdrawal = {
    amount: 50n * UNIT,
    announcedAt: SIGNED_AT,
    earliest: SIGNED_AT + 21 * DAY,
    latest: SIGNED_AT + 28 * DAY,
    state: "waiting",
  } as const;
  const html = words(screen({ withdrawal }));
  expect(html).not.toContain("Announce 50");
  expect(html).toMatch(/Can leave from 5 Feb 2027/);
});

it("does not offer to take money out while a refund could need it", () => {
  expect(words(screen({ reserve: 10n * UNIT }))).not.toContain("Taking money out");
});

it("shows no days of an announcement where they are only seconds", () => {
  expect(words(screen({}, { example: "late" }))).not.toContain("Taking money out");
});
