import { type ListRow, readVisaList } from "@arrivalpay/core";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { loadVisaSource } from "../lib/visa-sources.ts";
import { assertSameCounts, copyList, listText, readSavedList } from "./copy-list.ts";

const office = loadVisaSource("test-ie");
const period = { start: 1_000, end: 2_000 };

/** A made-up list: every third application is refused. */
const ROWS: ListRow[] = Array.from({ length: 60 }, (_, i) => ({
  number: String(70_000_000 + i * 37),
  result: i % 3 === 0 ? "Refused" : "Approved",
}));
const refusedIn = (rows: ListRow[]) => rows.filter(({ result }) => result === "Refused").length;
/** Gives these values one after the other, instead of random ones. */
const inThisOrder = (values: number[]) => () => values.shift() ?? 0;

describe("the copy of a list", () => {
  it("keeps the decisions and their counts", () => {
    const copy = copyList(ROWS);
    expect(copy).toHaveLength(60);
    expect(refusedIn(copy)).toBe(20);
  });

  it("gives every row a number of its own with 8 digits that starts with 0000", () => {
    const numbers = copyList(ROWS).map(({ number }) => number);
    expect(new Set(numbers).size).toBe(60);
    for (const number of numbers) expect(number).toMatch(/^0000[0-9]{4}$/);
  });

  it("holds none of the old numbers", () => {
    const text = listText(copyList(ROWS));
    expect(ROWS.filter(({ number }) => text.includes(number))).toEqual([]);
  });

  it("draws again when a new number is already in the list, or was already given", () => {
    const rows: ListRow[] = [
      { number: "00000007", result: "Refused" },
      { number: "70000001", result: "Approved" },
    ];
    // 7 is in the list, 8 is free, 8 was given, 9 is free. The last value leaves the order as it is.
    const copy = copyList(rows, inThisOrder([7, 8, 8, 9, 1]));
    expect(copy).toEqual([
      { number: "00000008", result: "Refused" },
      { number: "00000009", result: "Approved" },
    ]);
  });

  it("does not keep the order", () => {
    const copy = copyList(ROWS.slice(0, 3), inThisOrder([1, 2, 3, 0, 0]));
    expect(copy.map(({ number }) => number)).not.toEqual(["00000001", "00000002", "00000003"]);
  });

  it("stops at a list that is too long for the free numbers, instead of drawing forever", () => {
    const long = Array.from({ length: 5_001 }, (_, i) => ({ ...ROWS[0]!, number: String(i) }));
    expect(() => copyList(long)).toThrow("too long");
  });

  it("stops when the copy has other counts than the list", () => {
    const list = { approved: 183, refused: 41 };
    expect(() => assertSameCounts(list, { approved: 183, refused: 41 })).not.toThrow();
    expect(() => assertSameCounts(list, { approved: 184, refused: 40 })).toThrow("other counts");
  });
});

describe("the list that the copy is made from", () => {
  const file = new TextEncoder().encode(listText(ROWS));
  const fileSha256 = createHash("sha256").update(file).digest("hex");
  const wrong = "ab".repeat(32);
  const failure = async (bytes: Uint8Array, saved: { fileSha256: string; root: string }) => {
    try {
      await readSavedList(office, bytes, period, saved);
    } catch (error) {
      return (error as Error).message;
    }
    throw new Error("This list should have been stopped.");
  };

  it("is read when the file and the root are the confirmed ones", async () => {
    const { data } = await readVisaList(office, file, period);
    const list = await readSavedList(office, file, period, { fileSha256, root: data.root });
    expect(list).toMatchObject({ approved: 40, refused: 20 });
  });

  it("stops at another file before reading it, and shows no number", async () => {
    // Nobody could read these bytes as a list, so the message shows that nobody tried.
    const message = await failure(Uint8Array.of(255, 254), { fileSha256, root: wrong });
    expect(message).toContain("another file");
    expect(message).not.toMatch(/[0-9]{8}/);
  });

  it("stops at another root after reading it, and shows no number", async () => {
    const message = await failure(file, { fileSha256, root: wrong });
    expect(message).toContain("another root");
    expect(message).not.toMatch(/[0-9]{8}/);
  });
});
