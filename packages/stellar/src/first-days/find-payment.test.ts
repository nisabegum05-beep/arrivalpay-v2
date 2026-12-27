import { Keypair } from "@stellar/stellar-sdk";
import { createRequest, type PaymentRequest, requestHash } from "@arrivalpay/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeHorizon, type Payment } from "../../test/fixtures/fake-horizon.ts";
import { TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { findPayment } from "./find-payment.ts";

const DAY = 86_400;
const HASH = "cd".repeat(32);
const student = Keypair.random().publicKey();
const seller = Keypair.random().publicKey();
let request: PaymentRequest;
let matching: Payment;
/** Other people pay the same seller the same amount. */
const others = (count: number, at?: number): Payment[] =>
  Array.from({ length: count }, () => ({ from: student, to: seller, amount: "6.0000000", at }));

beforeEach(() => {
  const terms = { recipientName: "Tram", amount: "6", kind: "transport", description: "Pass" };
  request = createRequest({ recipient: seller, ...terms } as never, TEST_ASSET);
  const memo = requestHash(request);
  matching = { from: student, to: seller, amount: "6.0000000", memo, hash: HASH };
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("looking for an earlier payment", () => {
  const paid = () => ({ state: "paid", hash: HASH, paidBy: student });

  it("finds the exact payment", async () => {
    fakeHorizon({ payments: [matching] });
    expect(await findPayment(request)).toEqual(paid());
  });

  it.each([50, 200, 401])("finds it behind %i newer payments", async (newer) => {
    fakeHorizon({ payments: [...others(newer), matching] });
    expect(await findPayment(request)).toEqual(paid());
  });

  it("goes back to 24 hours before the request ends, and not further", async () => {
    const oldest = request.expiresAt - DAY;
    fakeHorizon({ payments: [...others(300), { ...matching, at: oldest }] });
    expect(await findPayment(request)).toEqual(paid());
    // The first page is already too old, so the broken second page is never asked for.
    fakeHorizon({ payments: [...others(300, oldest - 1), matching], brokenPage: 2 });
    expect(await findPayment(request)).toEqual({ state: "not-paid" });
  });

  it.each([
    ["amount", { amount: "5.9999999" }],
    ["memo", { memo: "00".repeat(32) }],
    ["issuer of the asset", { asset_issuer: seller }],
    ["recipient, such as one that the seller sent", { from: seller, to: student }],
  ])("does not take a payment with another %s for this one", async (_, changes) => {
    fakeHorizon({ payments: [{ ...matching, ...changes }] });
    expect(await findPayment(request)).toEqual({ state: "not-paid" });
  });
});

describe("a search that could not be finished", () => {
  it.each([1, 2, 3])(
    "is never taken for 'not paid' when page %i is missing",
    async (brokenPage) => {
      fakeHorizon({ payments: others(500), brokenPage });
      expect(await findPayment(request)).toEqual({ state: "unchecked" });
    },
  );

  it("waits until Horizon has seen the newest ledger", async () => {
    vi.useFakeTimers();
    let asked = 0;
    fakeHorizon({ payments: [matching], behind: () => (++asked < 3 ? 1 : 0) });
    const search = findPayment(request);
    await vi.runAllTimersAsync();
    expect(await search).toMatchObject({ state: "paid" });
    expect(asked).toBe(3);
  });

  it("gives up when Horizon stays behind", async () => {
    vi.useFakeTimers();
    fakeHorizon({ payments: [], behind: () => 1 });
    const search = findPayment(request);
    await vi.runAllTimersAsync();
    expect(await search).toEqual({ state: "unchecked" });
  });
});
