import type { ListRow } from "../../format/hashing.ts";
import type { PageHeading } from "../heading.ts";
import { readCzechiaHtml } from "./czechia-html.ts";
import { readIrelandPdf } from "./ireland-pdf.ts";
import { readPlainText } from "./plain-text.ts";

export type ListFile = {
  rows: ListRow[];
  /** One entry for each page, if files of this kind name their office and their days. */
  headings?: PageHeading[];
};
/** Turns a published file into rows. It must stop at a row it cannot read, never skip it. */
export type ListReader = (file: Uint8Array) => Promise<ListFile>;

/** The names that a settings file can use in its `reader` field. */
export const LIST_READERS: Record<string, ListReader> = {
  "ireland-pdf": readIrelandPdf,
  "plain-text": readPlainText,
};

/** Turns one web page into application numbers. It stops when the page is not built as expected. */
export type PageReader = (page: Uint8Array, title: string) => string[];

/** The same for offices with a cumulative list. */
export const PAGE_READERS: Record<string, PageReader> = { "czechia-html": readCzechiaHtml };
