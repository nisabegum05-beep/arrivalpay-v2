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
  /** `period`: each file holds the decisions of some days. `cumulative`: all decisions so far. */
  listType: "period" | "cumulative";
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
  return value as VisaSource;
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
