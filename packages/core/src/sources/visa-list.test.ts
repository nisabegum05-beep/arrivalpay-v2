import { describe, expect, it } from "vitest";
import vectors from "../../../../test-vectors/byte-format.json" with { type: "json" };
import { sourceId } from "../format/hashing.ts";
import { isRowInList, merkleProof } from "../merkle/merkle.ts";
import { madeUpPdf } from "./test/made-up-pdf.ts";
import { readVisaList, resultFor } from "./visa-list.ts";
import type { VisaSource } from "./visa-source.ts";

const PERIOD = { start: 1798416000, end: 1798502400 };
const SOURCE: VisaSource = {
  id: "test-ie",
  name: "Made-up visa office",
  country: "Testland",
  officialPage: null,
  numberPattern: "[0-9]{8}",
  reader: "plain-text",
  officeInFile: null,
  listType: "period",
  movesMoney: true,
};
const file = (text: string) => new TextEncoder().encode(text);
const read = (text: string) => readVisaList(SOURCE, file(text), PERIOD);

describe("readVisaList", () => {
  it.each(vectors.lists)("gives the root of the shared vectors for $id", async (vector) => {
    const text = vector.rows.map((row) => `${row.number} ${row.result}`).join("\n");
    const source = { ...SOURCE, id: vector.id, numberPattern: "[A-Z0-9]+" };
    const list = await readVisaList(source, file(`Made-up list\n\n${text}\n`), PERIOD);
    expect(list.data).toMatchObject({ source: vector.source, root: vector.root, ...PERIOD });
    expect(list.refused).toBe(vector.rows.filter((row) => row.result === "Refused").length);
  });

  it("gives the same root for the same rows in a PDF and in a text", async () => {
    const pdf = madeUpPdf([
      [
        { x: 50, y: 800, text: "Decisions for period from 28/12/2026 to 28/12/2026" },
        { x: 50, y: 780, text: "Mission: Testville" },
        { x: 50, y: 700, text: "00000042" },
        { x: 300, y: 700, text: "Refused" },
      ],
    ]);
    const fromPdf = await readVisaList(
      { ...SOURCE, reader: "ireland-pdf", officeInFile: "Testville" },
      pdf,
      PERIOD,
    );
    const fromText = await read("00000042 Refused");
    expect(fromPdf.data.root).toBe(fromText.data.root);
    expect(fromPdf.id).not.toBe(fromText.id);
    // Loading the PDF reader for the first time takes long on a busy computer.
  }, 60_000);

  it("counts a repeated row once", async () => {
    const list = await read("00000042 Refused\n00000017 Approved\n00000042 Refused");
    expect(list).toMatchObject({ approved: 1, refused: 1 });
    expect(list.rows).toHaveLength(2);
  });

  it.each([
    ["an empty file", "", /no rows/],
    ["a file with only headings", "Application Number Decision", /no rows/],
    ["an unreadable row", "00000017 Approved\n00000042 Pending", /^Row 2 /],
    ["a number that is too short", "00000017 Approved\n0000042 Refused", /^Row 2 /],
    ["a number that is too long", "00000017 Approved\n000000042 Refused", /^Row 2 /],
    [
      "two results for one number",
      "00000042 Refused\n00000017 Approved\n00000042 Approved",
      /^Rows 1 and 3 /,
    ],
  ])("makes no root from %s", async (_, text, message) => {
    const error = await read(text).catch((e: unknown) => e as Error);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(message);
    expect((error as Error).message).not.toMatch(/00000|42|17/);
  });

  it("rejects a text that is not UTF-8 and settings with an unknown reader", async () => {
    await expect(readVisaList(SOURCE, Uint8Array.of(0xff), PERIOD)).rejects.toThrow(/text/);
    const unknown = { ...SOURCE, reader: "constructor" };
    await expect(readVisaList(unknown, file("00000042 Refused"), PERIOD)).rejects.toThrow(/reader/);
  });
});

describe("an application that is not in the list", () => {
  const MISSING = "00000099";

  it("is not listed, which is neither a refusal nor an approval", async () => {
    // Every listed row is a refusal, so a careless default would show up here.
    const list = await read("00000042 Refused\n00005678 Refused");
    expect(resultFor(list, "00000042")).toBe("Refused");
    expect(resultFor(list, MISSING)).toBe("NotListed");
    expect(list.refused).toBe(2);
  });

  it("has no proof, and the proof of another row does not fit it", async () => {
    const { data, rows } = await read("00000042 Refused\n00005678 Refused");
    expect(() => merkleProof(data.source, rows, MISSING)).toThrow(/not in this list/);
    const borrowed = merkleProof(data.source, rows, "00000042");
    for (const result of ["Approved", "Refused"] as const)
      expect(
        isRowInList(sourceId("test-ie"), data.root, { number: MISSING, result }, borrowed),
      ).toBe(false);
  });
});
