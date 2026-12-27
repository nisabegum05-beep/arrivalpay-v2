import type { ListRow } from "../../format/hashing.ts";
import { readIrelandPdf } from "./ireland-pdf.ts";
import { readPlainText } from "./plain-text.ts";

/** Turns a published file into rows. It must stop at a row it cannot read, never skip it. */
export type ListReader = (file: Uint8Array) => Promise<ListRow[]>;

/** The names that a settings file can use in its `reader` field. */
export const LIST_READERS: Record<string, ListReader> = {
  "ireland-pdf": readIrelandPdf,
  "plain-text": readPlainText,
};
