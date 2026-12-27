import { hash } from "@stellar/stellar-sdk/base";
import {
  listId,
  sourceId,
  type ListRow,
  type VisaListData,
  type VisaResult,
} from "../format/hashing.ts";
import { bytesToHex } from "../format/hex.ts";
import { merkleRoot } from "../merkle/merkle.ts";
import { checkHeadings } from "./heading.ts";
import { LIST_READERS, type ListReader } from "./readers/index.ts";
import { isNumberOf, type VisaSource } from "./visa-source.ts";

export type VisaList = {
  /** The fingerprint that the checkers confirm on chain. */
  id: string;
  data: VisaListData;
  /** One row for each application number. */
  rows: ListRow[];
  approved: number;
  refused: number;
};

/** Reads a published file. Fails instead of giving a root when any part of it is in doubt. */
export async function readVisaList(
  source: VisaSource,
  file: Uint8Array,
  period: { start: number; end: number },
  readers: Record<string, ListReader> = LIST_READERS,
): Promise<VisaList> {
  if (source.listType === "cumulative")
    throw new Error(
      "This visa office publishes its list without the days. It can only be checked.",
    );
  const read = Object.hasOwn(readers, source.reader) ? readers[source.reader] : undefined;
  if (!read) throw new Error(`There is no list reader with the name "${source.reader}".`);
  const { rows: published, headings = [] } = await read(file);
  checkHeadings(source, period, headings);
  checkNumbers(published, source);

  const office = sourceId(source.id);
  const data = {
    source: office,
    fileSha256: bytesToHex(hash(file)),
    // This also rejects an empty list and two results for one number.
    root: merkleRoot(office, published),
    ...period,
  };
  const results = new Map(published.map(({ number, result }) => [number, result]));
  const rows = [...results].map(([number, result]): ListRow => ({ number, result }));
  const refused = rows.filter(({ result }) => result === "Refused").length;
  return { id: listId(data), data, rows, approved: rows.length - refused, refused };
}

/** An application that is not in the list has no decision yet. That is never a refusal. */
export function resultFor(list: Pick<VisaList, "rows">, number: string): VisaResult | "NotListed" {
  return list.rows.find((row) => row.number === number)?.result ?? "NotListed";
}

function checkNumbers(rows: readonly ListRow[], source: VisaSource): void {
  const wrong = rows.findIndex(({ number }) => !isNumberOf(source, number));
  if (wrong >= 0)
    throw new Error(`Row ${wrong + 1} does not have an application number of this visa office.`);
}
