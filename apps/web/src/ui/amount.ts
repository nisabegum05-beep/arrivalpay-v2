import { displayAmount, formatAmount } from "@arrivalpay/core";

/** An amount for people: "25", and "25.25" only when there are cents. */
export function shown(units: bigint): string {
  return displayAmount(formatAmount(units)).replace(/\.00$/, "");
}
