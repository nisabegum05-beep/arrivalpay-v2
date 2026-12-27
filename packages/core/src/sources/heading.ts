import { listPeriod } from "./period.ts";
import type { VisaSource } from "./visa-source.ts";

/** What one page of a published file says about itself. A part it does not say is missing. */
export type PageHeading = { office?: string; firstDay?: string; lastDay?: string };

const DAY_MS = 86_400_000;

/**
 * Stops when a file is not the one that the checker meant. A correct list with the wrong days or
 * office would get a list id that two careless checkers could confirm.
 */
export function checkHeadings(
  source: VisaSource,
  period: { start: number; end: number },
  headings: readonly PageHeading[],
): void {
  const { officeInFile } = source;
  if (officeInFile === null && headings.length === 0) return;
  if (officeInFile === null)
    throw new Error(
      'The file names its visa office. Set the expected name as "officeInFile" in the settings.',
    );
  if (headings.length === 0)
    throw new Error(
      `The file has no headings, but the visa office "${officeInFile}" was expected.`,
    );
  headings.forEach((heading, index) => {
    const page = `Page ${index + 1} of the file`;
    checkPeriod(page, heading, period);
    if (heading.office === undefined)
      throw new Error(`${page} does not say its visa office, but "${officeInFile}" was expected.`);
    if (heading.office !== officeInFile)
      throw new Error(
        `${page} says "${heading.office}", but the visa office "${officeInFile}" was expected.`,
      );
  });
}

function checkPeriod(
  page: string,
  { firstDay, lastDay }: PageHeading,
  { start, end }: { start: number; end: number },
): void {
  const day = (time: number) => new Date(time).toISOString().slice(0, 10);
  const expected = `${day(start * 1000)} to ${day(end * 1000 - DAY_MS)}`;
  if (firstDay === undefined || lastDay === undefined)
    throw new Error(`${page} does not say its period, but ${expected} was expected.`);
  const found = listPeriod(firstDay, lastDay);
  if (found.start !== start || found.end !== end)
    throw new Error(`${page} says ${firstDay} to ${lastDay}, but ${expected} was expected.`);
}
