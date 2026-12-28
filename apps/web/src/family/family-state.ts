import type { VisaResult } from "@arrivalpay/core";
import type { RefundPromise } from "@arrivalpay/stellar";
import { shown } from "../ui/amount.ts";
import { lengthOf } from "../ui/date.ts";

/** Everything that decides what the family sees. All of it is read from the chain or the list. */
export type FamilyFacts = {
  promise: RefundPromise | null;
  /** How many checkers confirmed the list that was published after the promise. */
  confirmations: number;
  /** What that list says about the application. Counts only once two checkers confirmed it. */
  decision: VisaResult | "NotListed";
  reserve: bigint;
  /** Seconds after the end of the promise in which a refusal can still be proven. */
  claimWindow: number;
  /** Seconds in which the school can pay the agency back without a fee. */
  lateGrace: number;
  now: number;
};

export type FamilyState =
  | "unsigned"
  | "signed"
  | "one-check"
  | "not-listed"
  | "refund-ready"
  | "refund-waits"
  | "paid"
  | "recorded"
  | "approval-open"
  | "approved"
  | "ended";

const CHECKS_NEEDED = 2;

/** Whether the school has paid the agency back. A promise can also close without any payment. */
export const isRepaid = (promise: RefundPromise | null) =>
  promise?.status === "Closed" && promise.agentPaidAt > 0;

export function familyState(facts: FamilyFacts): FamilyState {
  const { promise, confirmations, decision } = facts;
  if (!promise) return "unsigned";
  const isDecided = confirmations >= CHECKS_NEEDED;
  switch (promise.status) {
    case "OwedToAgent":
      return "paid";
    case "OwedToFamily":
      return "recorded";
    case "Closed":
      if (isRepaid(promise)) return "paid";
      return isDecided && decision === "Approved" ? "approved" : "ended";
    case "Signed":
      if (facts.now > promise.termEnd + facts.claimWindow) return "ended";
      if (confirmations === 0) return "signed";
      if (!isDecided) return "one-check";
      if (decision === "NotListed") return "not-listed";
      if (decision === "Approved") return "approval-open";
      return facts.reserve >= promise.amount ? "refund-ready" : "refund-waits";
  }
}

export type FamilyAction = "claim" | "record" | "close";
export type FamilyView = {
  state: FamilyState;
  title: string;
  text: string;
  /** The decision, once two checkers confirmed it. */
  result?: VisaResult;
  main?: FamilyAction;
  /** Whether the family may close the promise because the school paid by bank. */
  canReportBankRefund: boolean;
};

export function familyView(facts: FamilyFacts): FamilyView {
  const state = familyState(facts);
  const amount = shown(facts.promise?.amount ?? 0n);
  const isMoneyThere = facts.promise !== null && facts.reserve >= facts.promise.amount;
  const [title, text] = sentences(amount, isMoneyThere)[state];
  return {
    state,
    title,
    text,
    result: RESULTS[state],
    main: mainAction(state, isMoneyThere),
    canReportBankRefund: ["refund-ready", "refund-waits", "recorded"].includes(state),
  };
}

const RESULTS: Partial<Record<FamilyState, VisaResult>> = {
  "refund-ready": "Refused",
  "refund-waits": "Refused",
  recorded: "Refused",
  paid: "Refused",
  "approval-open": "Approved",
  approved: "Approved",
};

function mainAction(state: FamilyState, isMoneyThere: boolean): FamilyAction | undefined {
  if (state === "refund-ready" || (state === "recorded" && isMoneyThere)) return "claim";
  if (state === "refund-waits") return "record";
  if (state === "approval-open") return "close";
  return undefined;
}

const sentences = (
  amount: string,
  isMoneyThere: boolean,
): Record<FamilyState, [string, string]> => ({
  unsigned: [
    "The school has not signed yet.",
    "When it signs, its promise appears here with the amount and the last day.",
  ],
  signed: [
    `The school signed: it owes you ${amount} if the visa is refused.`,
    "Now the visa office decides. Three checkers read its list, and two of them must confirm it.",
  ],
  "one-check": ["One of two checks done.", "A second checker has to confirm the same list."],
  "not-listed": [
    "Not on this list yet.",
    "That is not a refusal. The visa office has not published a decision on this application. A later list can have it.",
  ],
  "refund-ready": [
    "Refused. Your refund is ready.",
    `You get the full ${amount} from the money that the agency keeps ready.`,
  ],
  "refund-waits": [
    "Refused. The ready money is too low right now.",
    `Record the refusal now. Then the school owes you ${amount}, and you can try again when the agency adds money.`,
  ],
  paid: [
    `You received ${amount}. Nothing to pay back.`,
    "The money is yours. What the school owes now, it owes to the agency.",
  ],
  recorded: [
    `Refusal recorded. The school owes you ${amount}.`,
    isMoneyThere
      ? "The agency has added money. You can get your refund now."
      : "The ready money was too low. Try again when the agency adds money.",
  ],
  "approval-open": [
    "Approved. No refund is needed.",
    "The school owes nothing, and no money moves. The promise can be closed now.",
  ],
  approved: [
    "Approved. The promise is closed.",
    "No money moved. The first days in the new city can begin.",
  ],
  ended: ["This promise has ended.", "Nothing is open between you and the school here."],
});

export type FamilyStep = { title: string; note: string; mark: "done" | "now" | "next" };

/** `repaid` is what the school paid the agency in all. The closed promise does not say it. */
export function familySteps(facts: FamilyFacts, repaid?: bigint): FamilyStep[] {
  const { promise, confirmations, decision, lateGrace } = facts;
  const amount = shown(promise?.amount ?? 0n);
  const isDecided = promise !== null && confirmations >= CHECKS_NEEDED;
  const isApproved = isDecided && decision === "Approved";
  const isRefused = isDecided && decision === "Refused";
  const isPaidBack = isRepaid(promise);
  const steps = [
    { title: "The school signs", note: promise ? `It owes ${amount} if refused` : "Its promise" },
    { title: "Two checks", note: `${Math.min(confirmations, CHECKS_NEEDED)} of 2 done` },
    isRefused
      ? { title: `0 → ${amount}`, note: "Refused" }
      : { title: "The decision", note: isApproved ? "Approved" : "Refused or approved" },
    isApproved
      ? { title: "Promise closed", note: "No money moves" }
      : {
          title: isPaidBack ? repaidTitle(repaid) : "The school repays",
          note: isPaidBack ? "The agency has it back" : `${lengthOf(lateGrace)} without a fee`,
        },
  ];
  const current = currentStep(familyState(facts), isPaidBack);
  const mark = (index: number) => (index < current ? "done" : index === current ? "now" : "next");
  return steps.map((step, index) => ({ ...step, mark: mark(index) }));
}

const repaidTitle = (repaid: bigint | undefined) =>
  repaid === undefined ? "The school has repaid it" : `The school repaid ${shown(repaid)}`;

function currentStep(state: FamilyState, isPaidBack: boolean): number {
  switch (state) {
    case "unsigned":
      return 0;
    case "signed":
    case "one-check":
    case "not-listed":
      return 1;
    case "refund-ready":
    case "refund-waits":
    case "recorded":
    case "approval-open":
      return 2;
    case "paid":
      return isPaidBack ? 4 : 3;
    case "approved":
    case "ended":
      return 4;
  }
}
