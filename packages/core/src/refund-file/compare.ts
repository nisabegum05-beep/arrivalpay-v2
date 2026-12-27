import { displayAmount, formatAmount } from "../amount/amount.ts";
import { sourceId } from "../format/hashing.ts";
import type { RefundFile } from "./refund-file.ts";

/** What a school promised, as the contract stores it. */
export type PromiseTerms = {
  school: string;
  code: string;
  source: string;
  family: string;
  amount: bigint;
  termEnd: number;
};
export type FileMismatch = {
  field: "code" | "school" | "office" | "family" | "amount" | "termEnd";
  message: string;
};

/**
 * Finds every field in which the family's file differs from the promise. The family should see this
 * on the day it gets the file, not after a refusal.
 */
export function compareRefundFile(file: RefundFile, promise: PromiseTerms): FileMismatch[] {
  const show = (amount: bigint) => displayAmount(formatAmount(amount));
  const day = (seconds: number) => new Date(seconds * 1000).toISOString().slice(0, 16) + " UTC";
  const rules: [FileMismatch["field"], boolean, string][] = [
    ["code", file.code === promise.code, "The promise has another code than your file."],
    ["school", file.school === promise.school, "The promise was signed by another school."],
    ["office", sourceId(file.office) === promise.source, "The promise names another visa office."],
    [
      "family",
      file.family === promise.family,
      "The promise names another family account, so the refund would not reach you.",
    ],
    [
      "amount",
      file.amount === promise.amount,
      `Your file says ${show(file.amount)}, but the school promised ${show(promise.amount)}.`,
    ],
    [
      "termEnd",
      file.termEnd === promise.termEnd,
      `Your file says the promise ends on ${day(file.termEnd)}, but it ends on ${day(promise.termEnd)}.`,
    ],
  ];
  return rules.filter(([, same]) => !same).map(([field, , message]) => ({ field, message }));
}
