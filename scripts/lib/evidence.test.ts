import type { Claim } from "@arrivalpay/stellar";
import { expect, it } from "vitest";
import { reportOn } from "./evidence.ts";

const claim: Claim = {
  what: "The family gets its refund",
  transaction: "a".repeat(64),
  amount: "25",
  asset: "TESTUSD",
};
const paid = {
  isSuccessful: true,
  at: "2026-12-27T21:03:00Z",
  moved: [{ amount: "25.0000000", asset: "TESTUSD" }],
  calls: [],
};
const second = { ...claim, transaction: "b".repeat(64) };

it.each([
  ["everything matches", 0, "All 2 transactions succeeded on Stellar, with the amounts above."],
  ["one does not match", 1, "1 of 2 transactions does NOT match."],
  [
    "one has no answer",
    2,
    "Stellar did not answer about 1 of 2 transactions. Try again in a minute.",
  ],
])("ends with the right sentence and exit code when %s", async (_, exitCode, sentence) => {
  const look = (hash: string) => {
    if (hash === claim.transaction || exitCode === 0) return Promise.resolve(paid);
    return exitCode === 1 ? Promise.resolve(undefined) : Promise.reject(new Error("no answer"));
  };
  const report = await reportOn([claim, second], { look, pauseMs: 0 });
  expect(report).toMatchObject({ exitCode, sentence });
});
