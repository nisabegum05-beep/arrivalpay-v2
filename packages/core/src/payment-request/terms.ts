import { formatAmount, parseAmount } from "../amount/amount.ts";
import { isPaymentKind, type PaymentKind } from "./kinds.ts";

/** What a payment is for. Whoever makes the request writes it, and nobody checks it. */
export type PaymentTerms = {
  recipientName: string;
  amount: string;
  kind: PaymentKind;
  description: string;
};

const MAX_NAME = 60;
const MAX_DESCRIPTION = 120;
const MAX_AMOUNT = "10000";
/** Line breaks and invisible characters, such as those that turn the direction of a text. */
const HIDDEN = /[\p{C}\p{Zl}\p{Zp}]/u;

/** Checks the terms and returns the amount in its one written form, so that equal means equal. */
export function checkTerms(value: Partial<Record<keyof PaymentTerms, unknown>>): PaymentTerms {
  const { recipientName, amount, kind, description } = value;
  if (!isPaymentKind(kind)) throw new Error("This kind of payment is not known.");
  if (typeof amount !== "string") throw new Error("The amount is missing.");
  const units = parseAmount(amount);
  if (units <= 0n || units > parseAmount(MAX_AMOUNT))
    throw new Error("The amount must be more than zero and at most 10,000.");
  return {
    recipientName: checkText(recipientName, "name of the recipient", MAX_NAME),
    amount: formatAmount(units),
    kind,
    description: checkText(description, "description", MAX_DESCRIPTION),
  };
}

function checkText(value: unknown, what: string, longest: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > longest || HIDDEN.test(value))
    throw new Error(`The ${what} must have 1 to ${longest} visible characters on one line.`);
  return value;
}
