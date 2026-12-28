import { readVisaList, type VisaList, type VisaSource } from "@arrivalpay/core";

/** Application numbers of a made-up list. No real number is ever used in a promise. */
export type MadeUpNumbers = { refused: string; approved: string; other: string };

const LIST_SECONDS = 8;

/** The days of a list that counts: it starts after the second in which the school signed. */
export function periodAfter(signedAt: number): { start: number; end: number } {
  const start = signedAt + 1;
  return { start, end: start + LIST_SECONDS };
}

/** A made-up list, read the same way as a published file. */
export function madeUpList(
  office: VisaSource,
  { refused, approved, other }: MadeUpNumbers,
  period: { start: number; end: number },
): Promise<VisaList> {
  const text = `${refused} Refused\n${approved} Approved\n${other} Approved`;
  return readVisaList(office, new TextEncoder().encode(text), period);
}
