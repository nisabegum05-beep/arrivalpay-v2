import type { VisaResult } from "../format/hashing.ts";

/** One web page of a growing list. The page decides the result, because its rows do not name one. */
export type ListPage = { address: string; title: string; result: VisaResult };

/** A visa office that publishes decisions. Everything particular to it is here or in its reader. */
export type VisaSource = {
  id: string;
  name: string;
  country: string;
  /** Where the office links its lists, or null for a made-up office. */
  officialPage: string | null;
  /** A regular expression for a whole application number. */
  numberPattern: string;
  /** The name of the reader that understands the files of this office. */
  reader: string;
  /** The name that the office writes on each page of its lists, or null if they have no heading. */
  officeInFile: string | null;
  /**
   * `period`: each file holds the decisions of some days. `cumulative`: web pages with all decisions
   * so far. Their rows have no day, so nobody can tell whether a decision came after a promise.
   */
  listType: "period" | "cumulative";
  /** Where a cumulative list is. A list of a period has none: each of its files has another address. */
  pages?: ListPage[];
  /** False for real offices: their lists are only checked and never settle a promise. */
  movesMoney: boolean;
};

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";

const FIELD_RULES: Record<keyof VisaSource, (value: unknown) => boolean> = {
  id: (value) => typeof value === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value),
  name: isText,
  country: isText,
  officialPage: (value) =>
    value === null || (typeof value === "string" && value.startsWith("https://")),
  numberPattern: (value) => typeof value === "string" && value !== "" && isPattern(value),
  reader: isText,
  officeInFile: (value) => value === null || isText(value),
  listType: (value) => value === "period" || value === "cumulative",
  pages: (value) => value === undefined || (Array.isArray(value) && value.every(isListPage)),
  movesMoney: (value) => typeof value === "boolean",
};

/** Checks the content of a settings file. An unknown field is an error, so that a typo is seen. */
export function parseVisaSource(value: unknown): VisaSource {
  if (typeof value !== "object" || value === null)
    throw new Error("The settings of a visa office must be an object.");
  const unknown = Object.keys(value).find((field) => !Object.hasOwn(FIELD_RULES, field));
  if (unknown !== undefined)
    throw new Error(`The settings of a visa office have no field "${unknown}".`);
  const fields = value as Record<string, unknown>;
  for (const [field, isValid] of Object.entries(FIELD_RULES))
    if (!isValid(fields[field]))
      throw new Error(`The field "${field}" is missing or wrong in the visa office settings.`);
  const source = value as VisaSource;
  const isCumulative = source.listType === "cumulative";
  if (isCumulative !== Boolean(source.pages?.length))
    throw new Error("Only a cumulative list has pages, and it needs at least one.");
  if (isCumulative && source.movesMoney)
    throw new Error("A cumulative list has no days, so it cannot move money.");
  return source;
}

function isListPage(value: unknown): boolean {
  const { address, title, result } = (value ?? {}) as Partial<Record<keyof ListPage, unknown>>;
  const isAddress = typeof address === "string" && address.startsWith("https://");
  return isAddress && isText(title) && (result === "Approved" || result === "Refused");
}

export function isNumberOf(source: VisaSource, number: string): boolean {
  return new RegExp(`^(?:${source.numberPattern})$`).test(number);
}

function isPattern(value: string): boolean {
  try {
    new RegExp(value);
    return true;
  } catch {
    return false;
  }
}
