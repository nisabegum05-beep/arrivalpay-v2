import { STANDARD_TIMES } from "@arrivalpay/stellar";
import type { RolePage } from "../app/route.ts";
import type { Pose } from "../drawings/Mouse.tsx";
import type { FamilyState } from "../family/family-state.ts";
import { lengthOf } from "../ui/date.ts";

export type StepFacts = {
  state: FamilyState;
  /** Whether the school has paid the agency back. */
  isRepaid: boolean;
  /** Whether the ready money covers the refund. */
  isMoneyThere: boolean;
  /** Whether everything on the student's page is paid. */
  isJourneyOver: boolean;
  amount: string;
  /** Seconds in which the school pays the agency back without a fee. */
  lateGrace: number;
};
/** What happens next in the demo. The visitor plays everyone. */
export type NextStep = {
  /** Whose turn it is. This person has the button on their own page. */
  who?: RolePage;
  title: string;
  text: string;
  /** What to do there. */
  todo?: string;
  /** The refund is finished. Without `who` nothing is left to do in this example. */
  isOver?: boolean;
};

export function nextStep(facts: StepFacts): NextStep {
  const { state, isRepaid, isMoneyThere, isJourneyOver, amount, lateGrace } = facts;
  if (state === "paid" && isRepaid) return isJourneyOver ? ALL_DONE : REPAID;
  if (state === "paid" && lateGrace < STANDARD_TIMES.lateGrace) return LATE(lateGrace);
  if (state === "approved" && isJourneyOver) return ARRIVED;
  if (state === "recorded" && isMoneyThere) return MONEY_IS_THERE;
  return STEPS(amount)[state];
}

/** `isDoneHere`: the step of this page was confirmed just now, and somebody else is next. */
export function stepPose(who: RolePage | undefined, page: RolePage, isDoneHere: boolean): Pose {
  if (who === page) return "ok";
  if (!who) return "cheering";
  return isDoneHere ? "thumbs-up" : "running";
}

const REPAID: NextStep = {
  who: "student",
  title: "That was the refund",
  text: "The family has its money, the school has paid the agency, and the ready money is full again.",
  todo: "Open the link of the new school. The family pays it from the refund.",
  isOver: true,
};
const ALL_DONE: NextStep = {
  title: "That was the whole way",
  text: "The refund came, the agency has its money back, and the next application is paid.",
  isOver: true,
};
const ARRIVED: NextStep = {
  title: "That was the whole way",
  text: "The promise closed without a payment, and the student has arrived.",
  isOver: true,
};
const MONEY_IS_THERE: NextStep = {
  who: "family",
  title: "The money is there now",
  text: "The agency has added it. The same refund works now.",
  todo: "Press “Get my refund”.",
};

const LATE = (lateGrace: number): NextStep => ({
  who: "school",
  title: "Now let the school be late",
  text: `The ${lengthOf(STANDARD_TIMES.lateGrace)} without a fee are ${lengthOf(lateGrace)} here, so that you can see them pass.`,
  todo: "Wait until the time without a fee is over. Then pay the agency.",
});

const STEPS = (amount: string): Record<FamilyState, NextStep> => ({
  unsigned: {
    who: "school",
    title: "First, the school signs",
    text: `It promises the family ${amount} back if the visa is refused.`,
    todo: "Sign the promise. You pay nothing in.",
  },
  signed: {
    who: "checkers",
    title: "Now the list is checked",
    text: "The visa office has published its decisions. Two of three checkers must confirm the list.",
    todo: "Confirm the list as the first checker.",
  },
  "one-check": {
    who: "checkers",
    title: "One more check",
    text: "A second checker must confirm the same list.",
    todo: "Confirm it as the second checker.",
  },
  "not-listed": {
    title: "Wait for the next list",
    text: "It can have the decision on this application.",
  },
  "refund-ready": {
    who: "family",
    title: "The refund is ready",
    text: "Two checkers confirmed the refusal.",
    todo: "Press “Get my refund”.",
  },
  "refund-waits": {
    who: "family",
    title: "The refusal can be recorded",
    text: "The ready money is too low for this refund.",
    todo: "Record the refusal. Then the school owes you the money.",
  },
  recorded: {
    who: "agency",
    title: "Now the agency adds money",
    text: "Then the family can get its refund.",
    todo: "Add the missing money.",
  },
  paid: {
    who: "school",
    title: "Now the school owes the agency",
    text: `The agency's money paid the family. The school owes the agency ${amount}.`,
    todo: `Pay the agency ${amount}.`,
  },
  "approval-open": {
    who: "family",
    title: "The visa is approved",
    text: "No refund is needed, and no money moves.",
    todo: "Close the promise.",
  },
  approved: {
    who: "student",
    title: "Now the student travels",
    text: "The first payments in the new city come next.",
    todo: "Ask the family for money, then pay for the ticket and the SIM card.",
  },
  ended: {
    title: "This example is over",
    text: "Start it again, or try the other one.",
    isOver: true,
  },
});
