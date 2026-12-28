import { createRefundFile, refundFileText } from "@arrivalpay/core";
import type { Example } from "./examples.ts";
import { PROMISED } from "./terms.ts";

/** When a promise ends that is signed now, in unix seconds. */
export const newTermEnd = ({ term }: Example) => Math.floor(Date.now() / 1000) + term;

/** The refund file of the family: what the school promises, with the number and its secret salt. */
export function newFileText(
  example: Example,
  contract: string,
  school: string,
  family: string,
): string {
  const { office, number } = example;
  const parties = { contract, school, family };
  return refundFileText(
    createRefundFile(office, {
      ...parties,
      amount: PROMISED,
      number,
      termEnd: newTermEnd(example),
    }),
  );
}
