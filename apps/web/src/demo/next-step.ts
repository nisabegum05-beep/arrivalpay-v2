import type { FamilyState } from "../family/family-state.ts";

export type NextAction = "sign" | "checker 1" | "checker 2" | "repay";
/** What happens next in the demo. The visitor plays everyone. */
export type NextStep = {
  title: string;
  text: string;
  /** Only for the others. The family's own button is on its screen. */
  button?: { label: string; action: NextAction };
  /** Nothing is left to do in this example. */
  isOver?: boolean;
};

export function nextStep(state: FamilyState, isRepaid: boolean, amount: string): NextStep {
  if (state === "paid" && isRepaid) return REPAID;
  return state === "paid" ? owed(amount) : STEPS(amount)[state];
}

const owed = (amount: string): NextStep => ({
  title: "Now you play the school again",
  text: `The agency's money paid the family. The school owes the agency ${amount} and has 7 days without a fee.`,
  button: { label: `Pay the agency ${amount}`, action: "repay" },
});

const REPAID: NextStep = {
  title: "That was the whole way",
  text: "The family has its refund, the school has paid the agency, and the ready money is full again.",
  isOver: true,
};

const STEPS = (amount: string): Record<Exclude<FamilyState, "paid">, NextStep> => ({
  unsigned: {
    title: "First you play the school",
    text: `Promise the family ${amount} back if the visa is refused. The school pays nothing in.`,
    button: { label: "Sign the promise", action: "sign" },
  },
  signed: {
    title: "Now you play the first checker",
    text: "The visa office has published its list. Confirm that this is the right one.",
    button: { label: "Confirm the list", action: "checker 1" },
  },
  "one-check": {
    title: "Now you play the second checker",
    text: "Two of the three checkers are enough.",
    button: { label: "Confirm the list", action: "checker 2" },
  },
  "not-listed": {
    title: "Wait for the next list",
    text: "It can have the decision on this application.",
  },
  "refund-ready": {
    title: "Your turn as the family",
    text: "Two checkers confirmed the refusal. Press “Get my refund”.",
  },
  "refund-waits": {
    title: "Your turn as the family",
    text: "Record the refusal, so that the school owes you the money.",
  },
  recorded: {
    title: "The agency adds money",
    text: "Then the family can get its refund.",
  },
  "approval-open": {
    title: "Your turn as the family",
    text: "The visa is approved. Press “Close the promise”.",
  },
  approved: {
    title: "That was the whole way",
    text: "The visa was approved, the promise is closed, and no money moved.",
    isOver: true,
  },
  ended: {
    title: "This example is over",
    text: "Start it again, or try the other one.",
    isOver: true,
  },
});
