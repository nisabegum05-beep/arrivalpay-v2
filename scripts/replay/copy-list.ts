import { type ListRow, readVisaList, type VisaList, type VisaSource } from "@arrivalpay/core";
import { createHash, randomInt } from "node:crypto";

/** A new number is 0000 and four more digits, so that nobody takes it for a real one. */
const START = "0000";
const FREE_DIGITS = 4;
const FREE_NUMBERS = 10 ** FREE_DIGITS;

/** Gives a whole number from 0 up to, but not including, `below`. */
type Draw = (below: number) => number;

/**
 * Reads a published list, and only the one that two checkers confirmed. The file is compared before
 * anything reads it, the root afterwards.
 */
export async function readSavedList(
  office: VisaSource,
  file: Uint8Array,
  period: { start: number; end: number },
  saved: { fileSha256: string; root: string },
): Promise<VisaList> {
  if (createHash("sha256").update(file).digest("hex") !== saved.fileSha256)
    throw new Error("This is another file than the one that was confirmed.");
  const list = await readVisaList(office, file, period);
  if (list.data.root !== saved.root)
    throw new Error("The rows give another root than the one that was confirmed.");
  return list;
}

/**
 * The same decisions under new random numbers and in a new random order. Nothing keeps which row
 * became which, and no new number is one of the list.
 */
export function copyList(rows: readonly ListRow[], draw: Draw = randomInt): ListRow[] {
  // At most half of the numbers are then taken by the list, so a free one is always left.
  if (rows.length > FREE_NUMBERS / 2) throw new Error("The list is too long for a copy.");
  const taken = new Set(rows.map(({ number }) => number));
  const copy = rows.map(({ result }): ListRow => ({ number: newNumber(taken, draw), result }));
  return shuffled(copy, draw);
}

/** The plain text that a made-up visa office publishes. */
export function listText(rows: readonly ListRow[]): string {
  return rows.map(({ number, result }) => `${number} ${result}`).join("\n");
}

type Counts = Pick<VisaList, "approved" | "refused">;

export function assertSameCounts(list: Counts, copy: Counts): void {
  if (list.approved !== copy.approved || list.refused !== copy.refused)
    throw new Error("The copy has other counts than the list.");
}

function newNumber(taken: Set<string>, draw: Draw): string {
  let number: string;
  do number = START + String(draw(FREE_NUMBERS)).padStart(FREE_DIGITS, "0");
  while (taken.has(number));
  taken.add(number);
  return number;
}

function shuffled(rows: ListRow[], draw: Draw): ListRow[] {
  const mixed = [...rows];
  for (let last = mixed.length - 1; last > 0; last--) {
    const other = draw(last + 1);
    [mixed[last], mixed[other]] = [mixed[other]!, mixed[last]!];
  }
  return mixed;
}
