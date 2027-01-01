import { expect, it } from "vitest";
import { CONTRACT, PROOFS, TRANSACTIONS } from "../proofs.ts";
import { CLAIMS } from "./claims.ts";

it("says something about each transaction of the page, once", () => {
  expect(TRANSACTIONS).toHaveLength(18);
  expect(new Set(TRANSACTIONS).size).toBe(18);
  expect(TRANSACTIONS).toContain(CONTRACT);
  for (const { steps } of PROOFS)
    for (const [, hash] of steps) expect(TRANSACTIONS).toContain(hash);
  expect(CLAIMS.map(({ transaction }) => transaction)).toEqual(TRANSACTIONS);
});

it("knows who pays whom in every refund and repayment of the page", () => {
  const steps = PROOFS.flatMap(({ steps }) => steps);
  const moves = steps.filter(([what]) => /family is paid|school pays (the agency|late)/.test(what));
  expect(moves).toHaveLength(4);
  for (const [what, hash] of moves) {
    const claim = CLAIMS.find(({ transaction }) => transaction === hash);
    expect(claim, what).toMatchObject({
      amount: expect.any(String) as string,
      from: expect.any(String) as string,
      to: expect.any(String) as string,
      contract: expect.any(String) as string,
      call: what.includes("family") ? "settle" : "pay",
    });
  }
});
