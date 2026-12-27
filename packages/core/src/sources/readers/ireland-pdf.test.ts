import { describe, expect, it } from "vitest";
import { madeUpPdf, type Cell } from "../test/made-up-pdf.ts";
import { readIrelandPdf } from "./ireland-pdf.ts";

const HEADINGS = [
  "Decisions for period from 01/02/2027 to 07/02/2027",
  "Application Decisions:",
  "Mission: Testville",
].map((text, i): Cell => ({ x: 50, y: 800 - i * 20, text }));

/** One table row. The two cells may sit slightly apart in height, as in the published files. */
function row(y: number, number: string, result: string, resultY = y): Cell[] {
  return [
    { x: 300, y: resultY, text: result },
    { x: 50, y, text: number },
  ];
}
const read = async (...cells: Cell[]) =>
  (await readIrelandPdf(madeUpPdf([[...HEADINGS, ...cells]]))).rows;

describe("readIrelandPdf", () => {
  it("reads the rows of every page from top to bottom and skips the headings", async () => {
    const file = madeUpPdf([
      [...HEADINGS, ...row(660, "00000042", "Refused"), ...row(700, "00000017", "Approved")],
      [...HEADINGS, ...row(700, "00001234", "Approved")],
    ]);
    const { rows, headings } = await readIrelandPdf(file);
    const heading = { office: "Testville", firstDay: "2027-02-01", lastDay: "2027-02-07" };
    expect(headings).toEqual([heading, heading]);
    expect(rows).toEqual([
      { number: "00000017", result: "Approved" },
      { number: "00000042", result: "Refused" },
      { number: "00001234", result: "Approved" },
    ]);
    // Loading the PDF reader for the first time takes long on a busy computer.
  }, 60_000);

  it("joins cells that are up to 2 units apart in height, but not more", async () => {
    expect(await read(...row(700, "00000042", "Refused", 698))).toHaveLength(1);
    await expect(read(...row(700, "00000042", "Refused", 697))).rejects.toThrow(/^Row 1 /);
  });

  it.each([
    ["a missing result", [{ x: 50, y: 660, text: "00000042" }]],
    ["a missing number", [{ x: 300, y: 660, text: "Refused" }]],
    ["an unknown result", row(660, "00000042", "Withdrawn")],
    ["a result in other letters", row(660, "00000042", "REFUSED")],
    ["a split number", [{ x: 90, y: 660, text: "0042" }, ...row(660, "0000", "Refused")]],
    ["an extra word", [{ x: 400, y: 660, text: "Appeal" }, ...row(660, "00000042", "Refused")]],
    ["a date in another heading", [{ x: 50, y: 660, text: "Printed on 08/02/2027" }]],
  ])("stops at %s and names the position, not the number", async (_, cells) => {
    const error = await read(...row(700, "00000017", "Approved"), ...cells).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).toMatch(/Row 2 /);
    expect(String(error)).not.toMatch(/0042|0017/);
  });

  it("says so when the file is not a PDF", async () => {
    const page = new TextEncoder().encode("<html>Access denied</html>");
    await expect(readIrelandPdf(page)).rejects.toThrow(/not a PDF/);
  });

  it("leaves the bytes of the caller unchanged", async () => {
    const file = madeUpPdf([row(700, "00000042", "Refused")]);
    const copy = Uint8Array.from(file);
    await readIrelandPdf(file);
    expect(file).toEqual(copy);
  });
});
