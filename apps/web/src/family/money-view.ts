import { shown } from "../ui/amount.ts";
import type { FamilyState } from "./family-state.ts";

/** "0 → 25": what the family has, and what it has with the refund. */
export type MoneyView = {
  before: string;
  /** Missing when no refund is open or the money was already used. */
  after?: string;
  note?: string;
  /** False while `after` is only a promise. */
  hasArrived: boolean;
};

const NOTES: Partial<Record<FamilyState, string>> = {
  signed: "if the visa is refused",
  "one-check": "if the visa is refused",
  "not-listed": "if the visa is refused",
  "refund-ready": "ready for you",
  "refund-waits": "what the school owes you",
  recorded: "what the school owes you",
};

export function moneyView(state: FamilyState, balance: bigint, amount: bigint): MoneyView {
  const note = NOTES[state];
  if (note)
    return { before: shown(balance), after: shown(balance + amount), note, hasArrived: false };
  if (state === "paid" && balance >= amount)
    return {
      before: shown(balance - amount),
      after: shown(balance),
      note: "yours",
      hasArrived: true,
    };
  return { before: shown(balance), hasArrived: false };
}
