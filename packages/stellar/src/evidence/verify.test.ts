import { describe, expect, it } from "vitest";
import EVIDENCE from "../../../../config/evidence.json" with { type: "json" };
import { type Claim, type Found, secondsBetween, verify, verifyAll } from "./verify.ts";

const refund: Claim = {
  what: "The family gets its refund",
  transaction: "a".repeat(64),
  amount: "25",
  asset: "TESTUSD",
  from: "the contract",
  to: "the family",
  contract: "the contract",
  call: "settle",
};
const movement = {
  amount: "25.0000000",
  asset: "TESTUSD",
  from: "the contract",
  to: "the family",
};
const paid = {
  isSuccessful: true,
  at: "2026-12-27T21:03:00Z",
  moved: [movement],
  calls: [{ contract: "the contract", name: "settle" }],
};
const stateOf = async (claim: Claim, found: Found) =>
  (await verify(claim, () => Promise.resolve(found))).state;

describe("verify", () => {
  it("accepts what is on Stellar as we say it, and gives the time of the ledger", async () => {
    expect(await verify(refund, () => Promise.resolve(paid))).toEqual({
      claim: refund,
      state: "true",
      at: paid.at,
    });
  });

  it.each<[string, Found]>([
    ["another amount", { ...paid, moved: [{ ...movement, amount: "24.0000000" }] }],
    ["another asset", { ...paid, moved: [{ ...movement, asset: "XLM" }] }],
    ["another recipient", { ...paid, moved: [{ ...movement, to: "a stranger" }] }],
    ["another sender", { ...paid, moved: [{ ...movement, from: "a stranger" }] }],
    ["another contract", { ...paid, calls: [{ contract: "another", name: "settle" }] }],
    ["another function", { ...paid, calls: [{ contract: "the contract", name: "pay" }] }],
    ["no call of a contract", { ...paid, calls: [] }],
    ["no money at all", { ...paid, moved: [] }],
    ["a failed transaction", { ...paid, isSuccessful: false }],
    ["a transaction that does not exist", undefined],
  ])("refuses %s", async (_, found) => {
    expect(await stateOf(refund, found)).toBe("false");
  });

  it("does not put two movements together to one that is right", async () => {
    const moved = [
      { ...movement, to: "a stranger" },
      { ...movement, amount: "1.0000000" },
    ];
    expect(await stateOf(refund, { ...paid, moved })).toBe("false");
  });

  it("does not put two calls together to one that is right", async () => {
    const calls = [
      { contract: "the contract", name: "pay" },
      { contract: "another", name: "settle" },
    ];
    expect(await stateOf(refund, { ...paid, calls })).toBe("false");
  });

  it("tells the USDC of Circle from the USDC of somebody else", async () => {
    const usdc = { ...refund, asset: "USDC", issuer: "circle" };
    const from = (issuer: string) => ({ ...paid, moved: [{ ...movement, asset: "USDC", issuer }] });
    expect(await stateOf(usdc, from("circle"))).toBe("true");
    expect(await stateOf(usdc, from("somebody"))).toBe("false");
  });

  it("asks only for success when a claim names nothing else", async () => {
    const signed: Claim = { what: "The school signs", transaction: refund.transaction };
    expect(await stateOf(signed, { ...paid, moved: [], calls: [] })).toBe("true");
  });

  it("asks again, and never calls an unanswered claim true", async () => {
    let asked = 0;
    const look = () => {
      asked++;
      return Promise.reject(new Error("no answer"));
    };
    expect(await verify(refund, look, 0)).toEqual({ claim: refund, state: "unknown" });
    expect(asked).toBe(3);
  });
});

describe("verifyAll", () => {
  const claims = Array.from({ length: 9 }, (_, index) => ({ ...refund, what: `Payment ${index}` }));

  it("asks only a few questions at a time, and answers in the order of the claims", async () => {
    let [open, most] = [0, 0];
    const look = async () => {
      most = Math.max(most, ++open);
      await new Promise((resolve) => setTimeout(resolve, 1));
      open--;
      return paid;
    };
    const told: string[] = [];
    const verdicts = await verifyAll(claims, {
      look,
      tell: (one) => told.push(one.claim.what),
    });
    expect(most).toBe(4);
    expect(verdicts.map(({ claim }) => claim)).toEqual(claims);
    expect(told.sort()).toEqual(claims.map(({ what }) => what));
  });
});

describe("secondsBetween", () => {
  const verdict = { claim: refund, state: "true" as const, at: "2026-12-27T21:02:55Z" };
  const later = { ...verdict, at: "2026-12-27T21:03:00Z" };

  it("counts by the clock of the ledger", () => {
    expect(secondsBetween(verdict, later)).toBe(5);
  });

  it("says nothing unless both are proven", () => {
    expect(secondsBetween({ claim: refund, state: "unknown" }, later)).toBeUndefined();
    expect(secondsBetween(verdict, { ...later, state: "false" })).toBeUndefined();
    expect(secondsBetween(undefined, later)).toBeUndefined();
  });
});

it("names the sender, the recipient, the contract and the call of every refund and repayment", () => {
  const byContract = (EVIDENCE as Claim[]).filter(({ call }) => call);
  expect(byContract.map(({ call }) => call).sort()).toEqual([
    "pay",
    "pay",
    ...Array<string>(6).fill("settle"),
  ]);
  for (const { from, to, contract, call, amount } of byContract) {
    expect(call === "settle" ? from : to).toBe(contract);
    expect([from, to].map((address) => address?.length)).toEqual([56, 56]);
    expect(amount).toBeDefined();
  }
});
