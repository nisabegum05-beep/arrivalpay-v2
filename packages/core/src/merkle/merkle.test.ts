import { describe, expect, it } from "vitest";
import vectors from "../../../../test-vectors/byte-format.json" with { type: "json" };
import { rowLeaf, sourceId, type ListRow } from "../format/hashing.ts";
import { hexToBytes32 } from "../format/hex.ts";
import { checkEveryRow, isRowInList, merkleProof, merkleRoot, rootFromProof } from "./merkle.ts";

const lists = vectors.lists.map((list) => ({ ...list, rows: list.rows as ListRow[] }));

describe.each(lists)("merkle tree of $id", ({ source, rows, root, proofs }) => {
  it("gives the shared root, whatever the order of the rows", () => {
    expect(merkleRoot(source, rows)).toBe(root);
    expect(merkleRoot(source, rows.toReversed())).toBe(root);
  });

  it("gives the shared proofs", () => {
    for (const { number, proof } of proofs)
      expect(merkleProof(source, rows, number)).toEqual(proof);
  });

  it("accepts every row and rejects it with the other result", () => {
    for (const row of rows) {
      const proof = merkleProof(source, rows, row.number);
      expect(isRowInList(source, root, row, proof)).toBe(true);
      const result = row.result === "Refused" ? "Approved" : "Refused";
      expect(isRowInList(source, root, { ...row, result }, proof)).toBe(false);
    }
  });

  it("counts the rows that are proven, and those that are rejected with the other result", () => {
    const all = { proven: rows.length, rejected: rows.length };
    expect(checkEveryRow(source, root, rows)).toEqual(all);
    expect(checkEveryRow(source, root, [...rows, ...rows].reverse())).toEqual(all);
    const another = merkleRoot(sourceId("other"), rows);
    expect(checkEveryRow(source, another, rows)).toEqual({ ...all, proven: 0 });
  });

  it("rejects a changed number, another office and a changed, short or long proof", () => {
    const row = rows[1]!;
    const proof = merkleProof(source, rows, row.number);
    const changedNumber = row.number.slice(0, -1) + "3";
    expect(isRowInList(source, root, { ...row, number: changedNumber }, proof)).toBe(false);
    expect(isRowInList(sourceId("other"), root, row, proof)).toBe(false);
    expect(isRowInList(source, root, row, proof.with(0, "00".repeat(32)))).toBe(false);
    expect(isRowInList(source, root, row, proof.slice(1))).toBe(false);
    expect(isRowInList(source, root, row, [...proof, root])).toBe(false);
  });

  it("does not accept an inner node as a row", () => {
    const row = rows[1]!;
    const [sibling, ...rest] = merkleProof(source, rows, row.number);
    const inner = rootFromProof(rowLeaf(source, row), [sibling!]);
    // The shorter proof does lead from the inner node to the root, so only hashing the row
    // itself keeps the node out.
    expect(rootFromProof(inner, rest)).toBe(root);
    const number = String.fromCharCode(...hexToBytes32(inner));
    expect(() => isRowInList(source, root, { number, result: "Refused" }, rest)).toThrow();
  });
});

describe("list rows", () => {
  const source = sourceId("test-ie");
  const first: ListRow = { number: "00000017", result: "Approved" };
  const second: ListRow = { number: "00000042", result: "Refused" };

  it("counts a repeated row once", () => {
    expect(merkleRoot(source, [first, second, first])).toBe(merkleRoot(source, [first, second]));
  });

  it("stops when one number has two results, naming only the row positions", () => {
    const rows: ListRow[] = [second, first, { ...second, result: "Approved" }];
    expect(() => merkleRoot(source, rows)).toThrow(
      new Error("Rows 1 and 3 give different results for the same application."),
    );
  });

  it("stops at an unreadable number, naming only its position", () => {
    expect(() => merkleRoot(source, [first, { ...second, number: "0000 042" }])).toThrow(
      new Error("Row 2 does not have a valid application number."),
    );
  });

  it("has no root for an empty list", () => {
    expect(() => merkleRoot(source, [])).toThrow("The list has no rows.");
  });

  it("uses the leaf of a single row as the root", () => {
    expect(merkleRoot(source, [first])).toBe(rowLeaf(source, first));
    expect(merkleProof(source, [first], first.number)).toEqual([]);
  });

  it("sorts by bytes, so digits come before letters and a prefix before the longer number", () => {
    const rows = ["A1", "9", "10", "1"].map((number): ListRow => ({ number, result: "Refused" }));
    const [one, ten, nine, a1] = ["1", "10", "9", "A1"].map((number) =>
      rowLeaf(source, { number, result: "Refused" }),
    );
    const proof = merkleProof(source, rows, "1");
    expect(proof[0]).toBe(ten);
    expect(proof[1]).toBe(rootFromProof(nine!, [a1!]));
    expect(merkleRoot(source, rows)).toBe(rootFromProof(one!, proof));
  });

  it("gives no proof for a number that is not in the list, without repeating it", () => {
    expect(() => merkleProof(source, [first], second.number)).toThrow(
      new Error("The application number is not in this list."),
    );
  });
});
