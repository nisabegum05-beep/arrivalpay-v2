import { hash } from "@stellar/stellar-sdk/base";
import { describe, expect, it } from "vitest";
import vectors from "../../../../test-vectors/byte-format.json" with { type: "json" };
import { bytesToHex } from "./hex.ts";
import { listId, promiseCode, rowLeaf, sourceId, type VisaResult } from "./hashing.ts";

const { salt, start, end, fileSha256 } = vectors;

describe.each(vectors.lists)("byte format of $id", (list) => {
  it("derives the shared source, code and leaf", () => {
    expect(sourceId(list.id)).toBe(list.source);
    expect(promiseCode(list.source, list.code.number, salt)).toBe(list.code.value);
    const row = { number: list.leaf.number, result: list.leaf.result as VisaResult };
    expect(rowLeaf(list.source, row)).toBe(list.leaf.value);
  });

  it("derives the shared list id from the file hash, root and period", () => {
    expect(bytesToHex(hash(vectors.fileText))).toBe(fileSha256);
    const visaList = { source: list.source, fileSha256, root: list.root, start, end };
    expect(listId(visaList)).toBe(list.listId);
    expect(listId({ ...visaList, end: end + 1 })).not.toBe(list.listId);
  });
});

describe("application numbers", () => {
  const source = sourceId("test-ie");

  it("keeps leading zeros", () => {
    expect(promiseCode(source, "0042", salt)).not.toBe(promiseCode(source, "42", salt));
  });

  it("accepts 1 to 32 characters", () => {
    for (const number of ["7", "A".repeat(32)])
      expect(rowLeaf(source, { number, result: "Refused" })).toMatch(/^[0-9a-f]{64}$/);
  });

  it.each(["", "A".repeat(33), "losa0042", "0000 042", "0000-042", "٤٢", "0042\n"])(
    "rejects %j without repeating it",
    (number) => {
      const message = "An application number has 1 to 32 capital letters or digits.";
      expect(() => promiseCode(source, number, salt)).toThrow(new Error(message));
      expect(() => rowLeaf(source, { number, result: "Refused" })).toThrow(new Error(message));
    },
  );
});

it("rejects a list period that does not fit the contract's unsigned time", () => {
  const list = { source: sourceId("test-ie"), fileSha256, root: fileSha256, start, end };
  for (const time of [-1, 1.5, Number.NaN, 2 ** 53])
    expect(() => listId({ ...list, start: time })).toThrow("whole number of seconds");
});
