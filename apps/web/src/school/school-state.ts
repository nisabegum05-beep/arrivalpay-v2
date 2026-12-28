import type { ContractTimes, RefundPromise } from "@arrivalpay/stellar";
import { shown } from "../ui/amount.ts";
import { dayOf } from "../ui/date.ts";

export type SchoolFacts = {
  promise: RefundPromise | null;
  /** What the family asks for, before there is a promise. */
  asked: bigint;
  /** Whether two checkers confirmed an approval. */
  isApproved: boolean;
  times: ContractTimes;
  /** The time of the newest ledger. The contract decides by it whether a payment is late. */
  now: number;
  /** The time of this device, which runs on between two ledgers. Only for counting down. */
  clock: number;
};
export type SchoolState = "asked" | "signed" | "owes-family" | "owes-agency" | "late" | "over";
export type SchoolView = {
  state: SchoolState;
  title: string;
  text: string;
  /** The words on the main button. */
  button?: string;
};

const DAY = 86_400;

export function schoolView(facts: SchoolFacts): SchoolView {
  const { promise, asked, isApproved } = facts;
  if (!promise)
    return {
      state: "asked",
      title: "A family asks for your promise.",
      text: `If the visa is refused, you owe the family ${shown(asked)}. You pay nothing now.`,
      button: "Sign the promise",
    };
  const amount = shown(promise.amount);
  switch (promise.status) {
    case "Signed":
      return {
        state: "signed",
        title: `You promised ${amount}.`,
        text: "You owe it only if the visa is refused. There is nothing to pay now.",
      };
    case "OwedToFamily":
      return {
        state: "owes-family",
        title: `You owe the family ${amount}.`,
        text: "The visa was refused, and the ready money of the agency was too low. You can pay the family yourself, or the agency adds money first.",
        button: `Pay the family ${amount}`,
      };
    case "OwedToAgent":
      return owesAgency(amount, promise.agentPaidAt, facts);
    case "Closed":
      return over(promise.agentPaidAt > 0, isApproved);
  }
}

function owesAgency(amount: string, paidAt: number, facts: SchoolFacts): SchoolView {
  const { times, now, clock } = facts;
  const lastMoment = paidAt + times.lateGrace;
  const fee = `${times.lateFeeBps / 100} %`;
  if (now > lastMoment)
    return {
      state: "late",
      title: `You owe the agency ${amount} and a fee.`,
      text: `The time without a fee is over. Now ${fee} is added.`,
      button: "Pay the agency",
    };
  const debt = { state: "owes-agency", title: `You owe the agency ${amount}.` } as const;
  // No button: the signature covers the exact sum, and a payment that runs after the end needs another.
  if (times.lateGrace < DAY)
    return {
      ...debt,
      text: `The family already has its refund. The time without a fee ${endsIn(lastMoment - clock)}. After that, ${fee} is added.`,
    };
  return {
    ...debt,
    text: `The family already has its refund. You can pay without a fee until ${dayOf(lastMoment)}. After that, ${fee} is added.`,
    button: `Pay the agency ${amount}`,
  };
}

const endsIn = (seconds: number) => (seconds > 0 ? `ends in ${seconds} seconds` : "is ending now");

function over(isRepaid: boolean, isApproved: boolean): SchoolView {
  if (isRepaid)
    return {
      state: "over",
      title: "Paid. You owe nothing.",
      text: "The agency has its money back, and you can promise as much as before.",
    };
  if (isApproved)
    return {
      state: "over",
      title: "Approved. You owe nothing.",
      text: "The student got the visa, so no refund was needed.",
    };
  return {
    state: "over",
    title: "The promise is closed. You owe nothing.",
    text: "Nothing is open between you and this family here.",
  };
}
