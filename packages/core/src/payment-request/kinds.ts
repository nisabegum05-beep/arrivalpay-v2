/** What a payment can be for. A new kind needs one line here and nothing else. */
export const PAYMENT_KINDS = {
  transport: "Transport",
  housing: "Housing",
  sim: "SIM card",
  food: "Food",
  "application-fee": "Application fee",
  "family-support": "Money from the family",
} as const;
export type PaymentKind = keyof typeof PAYMENT_KINDS;

export function isPaymentKind(value: unknown): value is PaymentKind {
  return typeof value === "string" && Object.hasOwn(PAYMENT_KINDS, value);
}
