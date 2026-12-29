import { isApplicationNumber, merkleNode, rowLeaf, type ListRow } from "../format/hashing.ts";
import { bytesToHex, hexToBytes32 } from "../format/hex.ts";

/** One hash that stands for the whole list. It does not depend on the order of `rows`. */
export function merkleRoot(source: string, rows: readonly ListRow[]): string {
  return treeLevels(source, sortedRows(rows)).at(-1)![0]!;
}

/** The hashes that lead from the row of `number` up to the root, lowest level first. */
export function merkleProof(source: string, rows: readonly ListRow[], number: string): string[] {
  const sorted = sortedRows(rows);
  const position = sorted.findIndex((row) => row.number === number);
  if (position < 0) throw new Error("The application number is not in this list.");
  return proofAt(treeLevels(source, sorted), position);
}

function proofAt(levels: readonly string[][], position: number): string[] {
  return levels.flatMap((level, height) => level[(position >> height) ^ 1] ?? []);
}

export function rootFromProof(leaf: string, proof: readonly string[]): string {
  return proof.reduce(merkleNode, leaf);
}

/** Takes the row instead of its hash: a shortened proof leads from an inner node to the root. */
export function isRowInList(
  source: string,
  root: string,
  row: ListRow,
  proof: readonly string[],
): boolean {
  return rootFromProof(rowLeaf(source, row), proof) === bytesToHex(hexToBytes32(root));
}

/** How many rows are proven, and how many are rejected when their result is changed. */
export function checkEveryRow(
  source: string,
  root: string,
  rows: readonly ListRow[],
): { proven: number; rejected: number } {
  const sorted = sortedRows(rows);
  const levels = treeLevels(source, sorted);
  const isProven = (row: ListRow, position: number) =>
    isRowInList(source, root, row, proofAt(levels, position));
  const changed = sorted.map(({ number, result }): ListRow => ({
    number,
    result: result === "Refused" ? "Approved" : "Refused",
  }));
  return {
    proven: sorted.filter(isProven).length,
    rejected: changed.filter((row, position) => !isProven(row, position)).length,
  };
}

/** Errors give the position in the list and never the number, which is private. */
function sortedRows(rows: readonly ListRow[]): ListRow[] {
  if (rows.length === 0) throw new Error("The list has no rows.");
  const seen = new Map<string, { row: ListRow; position: number }>();
  rows.forEach((row, index) => {
    const position = index + 1;
    if (!isApplicationNumber(row.number))
      throw new Error(`Row ${position} does not have a valid application number.`);
    const earlier = seen.get(row.number);
    if (earlier && earlier.row.result !== row.result)
      throw new Error(
        `Rows ${earlier.position} and ${position} give different results for the same application.`,
      );
    if (!earlier) seen.set(row.number, { row, position });
  });
  // Numbers are ASCII, so comparing the strings gives the same order as comparing the bytes.
  return [...seen.values()].map(({ row }) => row).sort((a, b) => (a.number < b.number ? -1 : 1));
}

/** All levels from the leaves to the root. */
function treeLevels(source: string, sorted: readonly ListRow[]): string[][] {
  let level = sorted.map((row) => rowLeaf(source, row));
  const levels = [level];
  while (level.length > 1) {
    level = parentLevel(level);
    levels.push(level);
  }
  return levels;
}

/** A node without a partner moves up unchanged. Doubling it could let two different lists share a root. */
function parentLevel(level: readonly string[]): string[] {
  const parents: string[] = [];
  for (let i = 0; i < level.length; i += 2) {
    const [a, b] = level.slice(i, i + 2);
    parents.push(b === undefined ? a! : merkleNode(a!, b));
  }
  return parents;
}
