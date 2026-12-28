import type { PaymentSearch } from "@arrivalpay/stellar";
import type { ActionState } from "../demo/action.ts";

export type PaymentFacts = {
  /** Why the link cannot be used. */
  problem?: string;
  /** The latest try to pay it from this tab. */
  action: ActionState;
  /** Whether somebody has paid it before. Undefined while it is being looked up. */
  search: PaymentSearch | undefined;
  amount: string;
};
export type PaymentView = {
  state: "unusable" | "looking" | "unchecked" | "payable" | "unknown" | "paid";
  title: string;
  text: string;
  canPay: boolean;
  canLookAgain?: boolean;
  hash?: string;
};

export function paymentView({ problem, action, search, amount }: PaymentFacts): PaymentView {
  if (problem)
    return {
      state: "unusable",
      title: "This link cannot be paid.",
      text: problem,
      canPay: false,
    };
  if (action.phase === "settled")
    return {
      state: "paid",
      title: `Paid. ${amount} has arrived.`,
      text: "The full amount is there. Nobody can pay this link a second time.",
      canPay: false,
      hash: action.hash,
    };
  if (action.phase === "unknown")
    return {
      state: "unknown",
      title: "The payment is on its way.",
      text: "The result is not known yet, so this link is not offered again.",
      canPay: false,
    };
  return beforePayment(search, amount);
}

function beforePayment(search: PaymentSearch | undefined, amount: string): PaymentView {
  switch (search?.state) {
    case undefined:
      return {
        state: "looking",
        title: "One moment.",
        text: "Looking whether somebody has already paid this.",
        canPay: false,
      };
    case "paid":
      return {
        state: "paid",
        title: "This is already paid.",
        text: "Nothing more is needed. The link cannot be paid twice.",
        canPay: false,
        hash: search.hash,
      };
    case "unchecked":
      return {
        state: "unchecked",
        title: "This could not be checked.",
        text: "Nobody knows right now whether it was paid before, so no payment is offered.",
        canPay: false,
        canLookAgain: true,
      };
    case "not-paid":
      return {
        state: "payable",
        title: `Pay ${amount}?`,
        text: "Check who gets the money and what it is for.",
        canPay: true,
      };
  }
}
