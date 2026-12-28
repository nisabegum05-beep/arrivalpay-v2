import { STANDARD_TIMES } from "@arrivalpay/stellar";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { EXAMPLES } from "../demo/examples.ts";
import { PROMISED } from "../demo/terms.ts";
import { words } from "../testing/demo-state.ts";
import { shown } from "../ui/amount.ts";
import { WhatIf } from "./WhatIf.tsx";

const DAY = 86_400;
const page = words(renderToStaticMarkup(<WhatIf />));

it("has the days and the fee of the contract", () => {
  const { lateGrace, lateFeeBps, withdrawNotice } = STANDARD_TIMES;
  expect([lateGrace / DAY, lateFeeBps / 100]).toEqual([7, 1]);
  expect(page).toContain("Seven days are without a fee. After that, 1 % is added.");
  expect(page).toContain(
    `announce that ${withdrawNotice / DAY} days before. Money for a proven refusal stays. A promise without a proven refusal is not kept back.`,
  );
});

it("has the numbers of the examples that it starts", () => {
  const late = PROMISED + (PROMISED * BigInt(STANDARD_TIMES.lateFeeBps)) / 10_000n;
  expect(page).toContain(`${shown(late)} …the school pays the agency late?`);
  const { readyMoney } = EXAMPLES["too-low"];
  expect(page).toContain(`${shown(readyMoney)} of ${shown(PROMISED)} …the ready money is too low?`);
});

it("lets each number count up to exactly what is written there", () => {
  const numbers = renderToStaticMarkup(<WhatIf />).matchAll(
    /class="counting" data-fixed="([^"]*)" style="--to:(\d+)"[^>]*><span>([^<]*)</g,
  );
  const ends = [...numbers].map(([, fixed = "", to = "", text = ""]) => [fixed + to, text]);
  expect(ends).toEqual([
    ["10", "10"],
    ["25.25", "25.25"],
    ["21", "21"],
  ]);
});
