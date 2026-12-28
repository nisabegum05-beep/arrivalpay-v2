import { createRefundFile, refundFileText } from "@arrivalpay/core";
import type { Example } from "./examples.ts";
import { PROMISED, TERM_DAYS } from "./terms.ts";

const DAY = 86_400;

/** The refund file of the family: what the school promises, with the number and its secret salt. */
export function newFileText(
  { office, number }: Example,
  contract: string,
  school: string,
  family: string,
): string {
  const termEnd = Math.floor(Date.now() / 1000) + TERM_DAYS * DAY;
  return refundFileText(
    createRefundFile(office, { contract, school, family, amount: PROMISED, number, termEnd }),
  );
}
