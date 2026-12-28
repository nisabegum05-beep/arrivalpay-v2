import { type ContractTimes, isLate, type RefundPromise, repayment } from "@arrivalpay/stellar";
import { shown } from "../ui/amount.ts";
import { dayOf, lengthOf } from "../ui/date.ts";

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
  /** What the school has to pay at this moment, with a late fee. */
  owes: string;
  /** The words on the main button. */
  button?: string;
};

const DAY = 86_400;

const NOTHING = { owes: "0" };

export function schoolView(facts: SchoolFacts): SchoolView {
  const { promise, asked, isApproved } = facts;
  if (!promise)
    return {
      ...NOTHING,
      state: "asked",
      title: "A family asks for your promise.",
      text: `If the visa is refused, you owe the family ${shown(asked)}. You pay nothing now.`,
      button: "Sign the promise",
    };
  const amount = shown(promise.amount);
  switch (promise.status) {
    case "Signed":
      return {
        ...NOTHING,
        state: "signed",
        title: `You promised ${amount}.`,
        text: "You owe it only if the visa is refused. There is nothing to pay now.",
      };
    case "OwedToFamily":
      return {
        state: "owes-family",
        title: `You owe the family ${amount}.`,
        text: "The visa was refused, and the ready money of the agency was too low. You can pay the family yourself, or the agency adds money first.",
        owes: amount,
        button: `Pay the family ${amount}`,
      };
    case "OwedToAgent":
      return owesAgency(promise, facts);
    case "Closed":
      return { ...NOTHING, ...over(promise.agentPaidAt > 0, isApproved) };
  }
}

function owesAgency(promise: RefundPromise, { times, now, clock }: SchoolFacts): SchoolView {
  const lastMoment = promise.agentPaidAt + times.lateGrace;
  const fee = `${times.lateFeeBps / 100} %`;
  const owes = shown(repayment(promise, times, now));
  const debt = { state: "owes-agency", title: `You owe the agency ${owes}.`, owes } as const;
  const button = `Pay the agency ${owes}`;
  if (isLate(promise, times, now))
    return {
      ...debt,
      state: "late",
      text: `The time without a fee is over, so ${fee} is added to the ${shown(promise.amount)}.`,
      button,
    };
  // No button: the signature covers the exact sum, and a payment that runs after the end needs another.
  if (times.lateGrace < DAY)
    return {
      ...debt,
      text: `The family already has its refund. The time without a fee ${endsIn(lastMoment - clock)}. After that, ${fee} is added.`,
    };
  return {
    ...debt,
    text: `The family already has its refund. You can pay without a fee until ${dayOf(lastMoment)}. After that, ${fee} is added.`,
    button,
  };
}

const endsIn = (seconds: number) =>
  seconds > 0 ? `ends in ${lengthOf(seconds)}` : "is ending now";

function over(isRepaid: boolean, isApproved: boolean): Omit<SchoolView, "owes"> {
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
