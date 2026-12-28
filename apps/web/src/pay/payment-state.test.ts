import { describe, expect, it } from "vitest";
import { type PaymentFacts, paymentView } from "./payment-state.ts";

const HASH = "ab".repeat(32);
const facts: PaymentFacts = {
  action: { phase: "idle" },
  search: { state: "not-paid" },
  amount: "6",
};
const view = (change: Partial<PaymentFacts>) => paymentView({ ...facts, ...change });

describe("what the payer reads", () => {
  it("can pay once it is certain that nobody has", () => {
    expect(view({})).toMatchObject({ state: "payable", title: "Pay 6?", canPay: true });
  });

  it("does not offer the payment while it still looks", () => {
    expect(view({ search: undefined })).toMatchObject({ state: "looking", canPay: false });
  });

  it("never calls an unfinished search not paid", () => {
    const { title, text, canPay, canLookAgain } = view({ search: { state: "unchecked" } });
    expect(title).toBe("This could not be checked.");
    expect(text).not.toMatch(/not paid/i);
    expect([canPay, canLookAgain]).toEqual([false, true]);
  });

  it("does not pay a link twice", () => {
    const paid = view({ search: { state: "paid", hash: HASH, paidBy: "G" } });
    expect(paid).toMatchObject({ state: "paid", title: "This is already paid.", canPay: false });
    expect(paid.hash).toBe(HASH);
  });

  it("says when the payment has arrived", () => {
    const paid = view({ action: { phase: "settled", hash: HASH } });
    expect(paid).toMatchObject({ state: "paid", title: "Paid. 6 has arrived.", canPay: false });
    expect(paid.hash).toBe(HASH);
  });

  // Two devices can still pay the same link at the same moment: docs/LIMITS.md.
  it("says only what this page does after a payment", () => {
    const before = view({ search: { state: "paid", hash: HASH, paidBy: "G" } });
    const now = view({ action: { phase: "settled", hash: HASH } });
    expect(before.text).toBe("Nothing more is needed. No second payment is offered.");
    expect(now.text).toBe("The full amount is there. This link is not offered again.");
  });

  it("offers no new payment while the result of one is not known", () => {
    const action = { phase: "unknown", hash: HASH, message: "Not confirmed yet." } as const;
    expect(view({ action })).toMatchObject({ state: "unknown", canPay: false });
  });

  it("lets the payer try again after a failure", () => {
    const action = { phase: "failed", message: "Your balance is too low." } as const;
    expect(view({ action })).toMatchObject({ state: "payable", canPay: true });
  });

  it("shows why a broken or old link cannot be paid", () => {
    const broken = view({ problem: "This request has expired. Ask for a new one." });
    expect(broken).toMatchObject({ state: "unusable", title: "This link cannot be paid." });
    expect(broken.text).toBe("This request has expired. Ask for a new one.");
    expect(broken.canPay).toBe(false);
  });
});
