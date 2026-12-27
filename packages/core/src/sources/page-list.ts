import { hash } from "@stellar/stellar-sdk/base";
import { type ListRow, sourceId } from "../format/hashing.ts";
import { bytesToHex } from "../format/hex.ts";
import { isRowInList, merkleProof, merkleRoot } from "../merkle/merkle.ts";
import { PAGE_READERS, type PageReader } from "./readers/index.ts";
import { resultFor } from "./visa-list.ts";
import { isNumberOf, type ListPage, type VisaSource } from "./visa-source.ts";

/**
 * A cumulative list. It has no days and no list id on purpose: checkers cannot confirm it and no
 * promise can be settled with it.
 */
export type PageList = {
  source: string;
  /**
   * The hash of the sorted rows as text, one "number result" in each line. The pages themselves can
   * change with every download, for example in their menu, while the decisions stay the same.
   */
  textSha256: string;
  root: string;
  /** One row for each application number, sorted. */
  rows: ListRow[];
  approved: number;
  refused: number;
};

/** Reads the pages of a cumulative list, in the order of the settings. */
export function readPageList(
  source: VisaSource,
  files: readonly Uint8Array[],
  readers: Record<string, PageReader> = PAGE_READERS,
): PageList {
  const { pages = [] } = source;
  const read = Object.hasOwn(readers, source.reader) ? readers[source.reader] : undefined;
  if (!read) throw new Error(`There is no page reader with the name "${source.reader}".`);
  if (files.length !== pages.length)
    throw new Error(`This list has ${pages.length} pages, but ${files.length} were given.`);
  const published = pages.flatMap((page, index) => {
    try {
      return readPage(source, page, files[index]!, read);
    } catch (error) {
      throw new Error(`Page ${index + 1}: ${(error as Error).message}`, { cause: error });
    }
  });

  const office = sourceId(source.id);
  // This also rejects two results for one number.
  const root = merkleRoot(office, published);
  const results = new Map(published.map(({ number, result }) => [number, result]));
  const rows = [...results]
    .map(([number, result]): ListRow => ({ number, result }))
    .sort((a, b) => (a.number < b.number ? -1 : 1));
  const text = rows.map(({ number, result }) => `${number} ${result}\n`).join("");
  const textSha256 = bytesToHex(hash(new TextEncoder().encode(text)));
  const refused = rows.filter(({ result }) => result === "Refused").length;
  return { source: office, textSha256, root, rows, approved: rows.length - refused, refused };
}

/** Whether exactly this row was published, proved against the root of the list. */
export function isListed({ source, root, rows }: PageList, row: ListRow): boolean {
  if (resultFor({ rows }, row.number) === "NotListed") return false;
  return isRowInList(source, root, row, merkleProof(source, rows, row.number));
}

function readPage(
  source: VisaSource,
  { title, result }: ListPage,
  file: Uint8Array,
  read: PageReader,
): ListRow[] {
  return read(file, title).map((number, index) => {
    if (!isNumberOf(source, number))
      throw new Error(`Number ${index + 1} is not an application number of this visa office.`);
    return { number, result };
  });
}
