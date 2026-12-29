import { describe, expect, it } from "vitest";
import { type Claim, readTransaction, verify, verifyAll } from "./evidence.ts";

const claim: Claim = {
  what: "The family gets its refund",
  transaction: "a".repeat(64),
  amount: "25",
  asset: "TESTUSD",
};
const paid = { isSuccessful: true, moved: [{ amount: "25.0000000", asset: "TESTUSD" }] };

describe("verify", () => {
  it("accepts a transaction that succeeded and moved the amount", async () => {
    expect(await verify(claim, () => Promise.resolve(paid))).toEqual({ claim, state: "true" });
  });

  it.each([
    ["another amount", { ...paid, moved: [{ amount: "24.0000000", asset: "TESTUSD" }] }],
    ["another asset", { ...paid, moved: [{ amount: "25.0000000", asset: "XLM" }] }],
    ["no money at all", { ...paid, moved: [] }],
    ["a failed transaction", { ...paid, isSuccessful: false }],
    ["a transaction that does not exist", undefined],
  ])("refuses %s", async (_, answer) => {
    expect((await verify(claim, () => Promise.resolve(answer))).state).toBe("false");
  });

  it("tells the USDC of Circle from the USDC of somebody else", async () => {
    const usdc = { ...claim, asset: "USDC", issuer: "circle" };
    const from = (issuer: string) => () =>
      Promise.resolve({ ...paid, moved: [{ amount: "25", asset: "USDC", issuer }] });
    expect((await verify(usdc, from("circle"))).state).toBe("true");
    expect((await verify(usdc, from("somebody"))).state).toBe("false");
  });

  it("asks only for success when a claim names no amount", async () => {
    const signed: Claim = { what: "The school signs", transaction: claim.transaction };
    const look = () => Promise.resolve({ isSuccessful: true, moved: [] });
    expect((await verify(signed, look)).state).toBe("true");
  });

  it("asks again, and never calls an unanswered claim true", async () => {
    let asked = 0;
    const look = () => {
      asked++;
      return Promise.reject(new Error("no answer"));
    };
    expect((await verify(claim, look, 0)).state).toBe("unknown");
    expect(asked).toBe(3);
  });
});

describe("verifyAll", () => {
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
    const report = await verifyAll([claim, second], look, 0);
    expect(report).toMatchObject({ exitCode, sentence });
  });
});

describe("readTransaction", () => {
  it("finds the money of contract calls, payments and swaps", () => {
    const moved = readTransaction([
      {
        type: "invoke_host_function",
        asset_balance_changes: [
          { type: "transfer", amount: "25.0000000", asset_type: "a", asset_code: "TESTUSD" },
        ],
      },
      { type: "payment", amount: "5.0000000", asset_type: "native" },
      {
        type: "path_payment_strict_send",
        amount: "4.9",
        asset_type: "a",
        asset_code: "USDC",
        asset_issuer: "circle",
      },
      { type: "change_trust" },
    ]);
    expect(moved).toEqual([
      { amount: "25.0000000", asset: "TESTUSD" },
      { amount: "5.0000000", asset: "XLM" },
      { amount: "4.9", asset: "USDC", issuer: "circle" },
    ]);
  });
});
