import type { ListRow, VisaResult } from "../../format/hashing.ts";

const ROW = /^([A-Z0-9]+) (Approved|Refused)$/;
/** A line with a digit or a result may be a decision, so it is never skipped silently. */
const MAY_BE_ROW = /\d|approved|refused/i;

/** Turns lines such as "00000042 Refused" into rows and stops at the first one it cannot read. */
export function rowsFromLines(lines: readonly string[], heading?: RegExp): ListRow[] {
  const rows: ListRow[] = [];
  for (const line of lines) {
    if (!MAY_BE_ROW.test(line) || heading?.test(line)) continue;
    const match = ROW.exec(line);
    // The line itself stays out of the error because it can hold an application number.
    if (!match)
      throw new Error(
        `Row ${rows.length + 1} cannot be read. It must be an application number and then Approved or Refused.`,
      );
    rows.push({ number: match[1]!, result: match[2] as VisaResult });
  }
  return rows;
}
