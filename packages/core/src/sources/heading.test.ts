import { describe, expect, it } from "vitest";
import { listPeriod } from "./period.ts";
import { madeUpPdf } from "./test/made-up-pdf.ts";
import { readVisaList } from "./visa-list.ts";
import type { VisaSource } from "./visa-source.ts";

const SOURCE: VisaSource = {
  id: "xx-test",
  name: "Made-up visa office",
  country: "Testland",
  officialPage: null,
  numberPattern: "[0-9]{8}",
  reader: "ireland-pdf",
  officeInFile: "Testville",
  listType: "period",
  movesMoney: false,
};
const PERIOD = "Decisions for period from 01/02/2027 to 07/02/2027";
const OFFICE = "Mission: Testville";

/** Each page has its own headings and one row. */
function pdf(...headings: string[][]): Uint8Array {
  return madeUpPdf(
    headings.map((lines, page) => [
      ...lines.map((text, i) => ({ x: 50, y: 800 - i * 20, text })),
      { x: 50, y: 600, text: `0000004${page}` },
      { x: 300, y: 600, text: "Refused" },
    ]),
  );
}
const read = (file: Uint8Array, source = SOURCE) =>
  readVisaList(source, file, listPeriod("2027-02-01", "2027-02-07"));

describe("the heading of a published list", () => {
  it("must name the expected office and days on every page", async () => {
    const list = await read(pdf([PERIOD, OFFICE], [PERIOD, OFFICE]));
    expect(list.refused).toBe(2);
    // Loading the PDF reader for the first time takes long on a busy computer.
  }, 60_000);

  it.each([
    [
      "another first day",
      pdf([PERIOD.replace("01/02", "31/01"), OFFICE]),
      "Page 1 of the file says 2027-01-31 to 2027-02-07, but 2027-02-01 to 2027-02-07 was expected.",
    ],
    [
      "another last day",
      pdf([PERIOD.replace("07/02", "08/02"), OFFICE]),
      "Page 1 of the file says 2027-02-01 to 2027-02-08, but 2027-02-01 to 2027-02-07 was expected.",
    ],
    [
      "another office",
      pdf([PERIOD, "Mission: Otherton"]),
      'Page 1 of the file says "Otherton", but the visa office "Testville" was expected.',
    ],
    [
      "no heading",
      pdf([]),
      "Page 1 of the file does not say its period, but 2027-02-01 to 2027-02-07 was expected.",
    ],
    [
      "a period without an office",
      pdf([PERIOD]),
      'Page 1 of the file does not say its visa office, but "Testville" was expected.',
    ],
    [
      "a second page of another week",
      pdf([PERIOD, OFFICE], [PERIOD.replace("01/02", "02/02"), OFFICE]),
      "Page 2 of the file says 2027-02-02 to 2027-02-07, but 2027-02-01 to 2027-02-07 was expected.",
    ],
    [
      "a second page of another office",
      pdf([PERIOD, OFFICE], [PERIOD, "Mission: Otherton"]),
      'Page 2 of the file says "Otherton", but the visa office "Testville" was expected.',
    ],
    [
      "a second page without a heading",
      pdf([PERIOD, OFFICE], []),
      "Page 2 of the file does not say its period, but 2027-02-01 to 2027-02-07 was expected.",
    ],
    [
      "two offices on one page",
      pdf([PERIOD, OFFICE, "Mission: Otherton"]),
      'Page 1 of the file says "Testville and Otherton", but the visa office "Testville" was expected.',
    ],
  ])("stops at %s and says what was expected and found", async (_, file, message) => {
    await expect(read(file)).rejects.toThrow(new Error(message));
  });

  it("must not be left out of the settings or of the file", async () => {
    const noName = { ...SOURCE, officeInFile: null };
    await expect(read(pdf([PERIOD, OFFICE]), noName)).rejects.toThrow(/"officeInFile"/);
    const text = new TextEncoder().encode("00000042 Refused");
    await expect(read(text, { ...SOURCE, reader: "plain-text" })).rejects.toThrow(/no headings/);
  });
});
