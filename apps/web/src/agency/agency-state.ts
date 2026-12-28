import type { PendingWithdrawal, PromiseStatus } from "@arrivalpay/stellar";
import { shown } from "../ui/amount.ts";
import { dayOf, lengthOf } from "../ui/date.ts";

export type AgencyFacts = {
  /** Of the one promise in this demo. Undefined before the school signs. */
  status: PromiseStatus | undefined;
  agentPaidAt: number;
  reserve: bigint;
  /** What the school has promised or owes. */
  openTotal: bigint;
  /** What the agency has outside the ready money. */
  own: bigint;
  /** Seconds in which the school pays back without a fee. */
  lateGrace: number;
};
export type AgencyView = {
  state: "calm" | "too-low" | "owed" | "back";
  title: string;
  text: string;
  /** How much the agency can add, when more is needed. */
  canAdd?: string;
};

const DAY = 86_400;

export function agencyView(facts: AgencyFacts): AgencyView {
  const { status, agentPaidAt, reserve, openTotal, own, lateGrace } = facts;
  const [ready, promised] = [shown(reserve), shown(openTotal)];
  if (status === "OwedToAgent")
    return {
      state: "owed",
      title: `The school owes you ${promised}.`,
      text: `Your money paid the family. The school can pay it back without a fee ${lateGrace < DAY ? `for ${lengthOf(lateGrace)}` : `until ${dayOf(agentPaidAt + lateGrace)}`}.`,
    };
  if (status === "Closed" && agentPaidAt > 0)
    return {
      state: "back",
      title: "Your money is back.",
      text: `The school has paid, and ${ready} is ready for the next refund.`,
    };
  if (openTotal === 0n)
    return {
      state: "calm",
      title: `${ready} is ready. Nothing is promised.`,
      text: "Refunds are paid from this money, but only for schools that you gave a limit.",
    };
  if (reserve < openTotal)
    return {
      state: "too-low",
      title: "Your ready money is too low.",
      text: `${promised} is promised, and ${ready} is here. A refund has to wait until you add money.`,
      canAdd: own > 0n ? shown(own) : undefined,
    };
  return {
    state: "calm",
    title: "Your ready money covers every promise.",
    text: "If a visa is refused, the family is paid from it. The school then owes you the amount.",
  };
}

/** A family can see an announcement long before any money leaves. */
export function withdrawalText(pending: PendingWithdrawal | null): string {
  if (!pending || pending.state === "over")
    return "You must announce it 21 days before, so that every family can see it. Money that a family is owed always stays.";
  const { amount, earliest, latest } = pending;
  return `Announced: ${shown(amount)} can leave from ${dayOf(earliest)} to ${dayOf(latest)}. Every family can see this.`;
}
