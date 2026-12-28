import type { PromiseStatus } from "@arrivalpay/stellar";
import { shown } from "../ui/amount.ts";

/** The ready money means little without the promises that it has to cover. */
export function readyMoneyText(
  status: PromiseStatus | undefined,
  reserve: bigint,
  openTotal: bigint,
): string {
  if (openTotal === 0n) return "No promise is open.";
  if (status === "OwedToAgent")
    return `The school owes the agency ${shown(openTotal)}. Then this money is full again.`;
  const covers = reserve >= openTotal ? "covers" : "does not cover";
  return `Open promises: ${shown(openTotal)}. This money ${covers} them.`;
}
