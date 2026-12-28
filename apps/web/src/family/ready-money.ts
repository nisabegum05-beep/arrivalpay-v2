import type { PendingWithdrawal, PromiseStatus } from "@arrivalpay/stellar";
import { shown } from "../ui/amount.ts";
import { dayOf } from "../ui/date.ts";
import { WHAT_STAYS } from "../ui/what-stays.ts";

export type ReadyMoneyFacts = {
  status: PromiseStatus | undefined;
  reserve: bigint;
  /** What the school has promised or owes. */
  openTotal: bigint;
  /** What the school has to pay the agency at this moment, with a late fee. */
  owed: bigint;
};

/** The ready money means little without the promises that it has to cover. */
export function readyMoneyText({ status, reserve, openTotal, owed }: ReadyMoneyFacts): string {
  if (openTotal === 0n) return "No promise is open.";
  if (status === "OwedToAgent")
    return `The school owes the agency ${shown(owed)}. Then this money is full again.`;
  const covers = reserve >= openTotal ? "covers" : "does not cover";
  return `Open promises: ${shown(openTotal)}. This money ${covers} them.`;
}

/** The agency has to announce it, so that a family reads it here long before any money leaves. */
export function announcedText(pending: PendingWithdrawal | null): string | undefined {
  if (!pending || pending.state === "over") return undefined;
  const { amount, earliest, latest } = pending;
  return `The agency has announced to take out ${shown(amount)}, from ${dayOf(earliest)} to ${dayOf(latest)}. ${WHAT_STAYS}`;
}
