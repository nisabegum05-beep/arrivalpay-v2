import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONTRACT_ERRORS, contractError } from "@arrivalpay/stellar";
import { expect, it } from "vitest";

const source = readFileSync(
  resolve(import.meta.dirname, "../contracts/arrivalpay/src/errors.rs"),
  "utf8",
);
const inContract = [...source.matchAll(/^ {4}([A-Z][A-Za-z]+) = (\d+),$/gm)].map(
  ([, name, code]) => ({ name: name!, code: Number(code) }),
);
const constant = (name: string) => name.replace(/(?<=[a-z])(?=[A-Z])/g, "_").toUpperCase();

it("has one plain sentence for every error of the contract, and no others", () => {
  expect(inContract).toHaveLength(source.split("\n").filter((line) => line.includes(" = ")).length);
  const known = Object.entries(CONTRACT_ERRORS).map(([code, [name]]) => [Number(code), name]);
  expect(known).toEqual(inContract.map(({ name, code }) => [code, constant(name)]));

  const sentences = inContract.map(({ code }) => contractError(code).message);
  for (const sentence of sentences) expect(sentence).toMatch(/^[A-Z][^#{}]{15,}\.$/);
  expect(new Set(sentences).size).toBe(inContract.length);
});
