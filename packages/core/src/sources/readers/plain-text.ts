import type { ListRow } from "../../format/hashing.ts";
import { rowsFromLines } from "./text-rows.ts";

/** Reads a text file with one row per line. The made-up offices use it. */
export function readPlainText(file: Uint8Array): Promise<ListRow[]> {
  return Promise.resolve(rowsFromLines(decode(file).split(/\r?\n/)));
}

function decode(file: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(file);
  } catch {
    throw new Error("The file is not a text file.");
  }
}
