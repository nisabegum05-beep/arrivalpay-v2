import { expect, it } from "vitest";
import { EXAMPLES } from "./examples.ts";
import { setupSteps } from "./setup-steps.ts";

const ids = (hasWallet: boolean) => setupSteps(EXAMPLES.refused, hasWallet).map(({ id }) => id);

it("asks a wallet only when there is one, and before the money of the agency", () => {
  expect(ids(false)).not.toContain("wallet");
  expect(ids(true)).toEqual(["accounts", "token", "contract", "wallet", "deposit", "limit"]);
});

it("says why the wallet has to sign", () => {
  const step = setupSteps(EXAMPLES.refused, true).find(({ id }) => id === "wallet")!;
  expect(`${step.title} ${step.text}`).toMatch(/wallet.*sign once.*test dollar/i);
});
