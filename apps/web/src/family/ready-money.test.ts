import type { PromiseStatus } from "@arrivalpay/stellar";
import { expect, it } from "vitest";
import { readyMoneyText } from "./ready-money.ts";

const UNIT = 10_000_000n;

it.each<[PromiseStatus | undefined, bigint, bigint, RegExp]>([
  [undefined, 100n, 0n, /No promise is open/],
  ["Signed", 100n, 25n, /Open promises: 25\. This money covers them/],
  ["Signed", 10n, 25n, /Open promises: 25\. This money does not cover them/],
  ["OwedToFamily", 10n, 25n, /does not cover/],
  ["OwedToAgent", 75n, 25n, /The school owes the agency 25/],
  ["Closed", 100n, 0n, /No promise is open/],
])("says what is open in the state %s with %s ready", (status, reserve, open, text) => {
  expect(readyMoneyText(status, reserve * UNIT, open * UNIT)).toMatch(text);
});
