import { Keypair, StrKey } from "@stellar/stellar-sdk/base";
import { describe, expect, it } from "vitest";
import { promiseCode, sourceId } from "../format/hashing.ts";
import type { VisaSource } from "../sources/visa-source.ts";
import { compareRefundFile } from "./compare.ts";
import { createRefundFile, parseRefundFile, refundFileText } from "./refund-file.ts";

const NUMBER = "00000042";
const OFFICE: VisaSource = {
  id: "xx-test",
  name: "Made-up visa office",
  country: "Testland",
  officialPage: null,
  numberPattern: "[0-9]{8}",
  reader: "plain-text",
  officeInFile: null,
  listType: "period",
  movesMoney: true,
};
const account = () => Keypair.random().publicKey();
const TERMS = {
  contract: StrKey.encodeContract(new Uint8Array(32).fill(1)),
  school: account(),
  family: account(),
  amount: 250_000_000n,
  number: NUMBER,
  termEnd: 1_830_000_000,
};
const file = createRefundFile(OFFICE, TERMS);
const text = refundFileText(file);

/** Everything an error could carry to a screen or a log. */
function errorText(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    const { message, stack, cause } = error as Error;
    return [message, stack, String(cause)].join("\n");
  }
  throw new Error("Expected an error.");
}
const expectNoSecret = (output: string) => {
  expect(output).not.toContain(file.number);
  expect(output).not.toContain(file.salt);
};

describe("a refund file", () => {
  it("comes back unchanged and holds every field", () => {
    expect(parseRefundFile(text)).toEqual(file);
    expect(file).toMatchObject({ ...TERMS, network: "testnet", office: "xx-test" });
    expect(file.code).toBe(promiseCode(sourceId("xx-test"), NUMBER, file.salt));
    expect(JSON.parse(text)).toMatchObject({ amount: "25.0000000", term_end: 1_830_000_000 });
  });

  it("gets a new salt each time, so that the same number never gives the same code", () => {
    expect(createRefundFile(OFFICE, TERMS).code).not.toBe(file.code);
  });

  it("survives other line ends and space around it", () => {
    expect(parseRefundFile(`\n${text.replaceAll("\n", "\r\n")}\r\n`)).toEqual(file);
  });

  it("is rejected when any single character is changed, without showing the number or the salt", () => {
    for (let i = 0; i < text.length; i++) {
      const other = text[i] === "7" ? "8" : "7";
      const output = errorText(() => parseRefundFile(text.slice(0, i) + other + text.slice(i + 1)));
      expect(output).toMatch(/refund file/);
      expect(output).not.toContain(file.salt.slice(0, 16));
      expect(output).not.toContain(NUMBER);
    }
  });

  it("is rejected when a character is missing or a field is repeated", () => {
    for (let i = 0; i < text.length; i++)
      expectNoSecret(errorText(() => parseRefundFile(text.slice(0, i) + text.slice(i + 1))));
    expect(() => parseRefundFile(text.replace("{", '{\n  "amount": "99.0000000",'))).toThrow();
  });

  it.each(["", "null", "[]", '{"type":"other"}', NUMBER])("is not %j", (other) => {
    const output = errorText(() => parseRefundFile(other));
    expect(output).toMatch(/not an ArrivalPay refund file/);
    expect(output).not.toContain(NUMBER);
  });

  it("is rejected when its code belongs to another number, even with a correct checksum", () => {
    const wrong = refundFileText({ ...file, number: "00000043" });
    const output = errorText(() => parseRefundFile(wrong));
    expect(output).toMatch(/code in this refund file does not belong/);
    expect(output).not.toContain("00000043");
    expectNoSecret(output);
  });

  it.each([
    ["contract", { contract: TERMS.school }],
    ["school", { school: "GABC" }],
    ["family", { family: TERMS.contract }],
    ["amount", { amount: 0n }],
    ["number", { number: "12 34" }],
    ["salt", { salt: "07" }],
    ["term_end", { termEnd: 1.5 }],
  ])("is rejected for a wrong %s with a correct checksum", (field, change) => {
    const output = errorText(() => parseRefundFile(refundFileText({ ...file, ...change })));
    expect(output).toContain(`"${field}"`);
    expect(output).not.toContain("12 34");
  });

  it("is not made for a number the office does not use, or for a real office", () => {
    const wrongNumber = errorText(() => createRefundFile(OFFICE, { ...TERMS, number: "4215" }));
    expect(wrongNumber).toMatch(/application number/);
    expect(wrongNumber).not.toContain("4215");
    const real = { ...OFFICE, movesMoney: false };
    expect(errorText(() => createRefundFile(real, TERMS))).toMatch(/only be checked/);
  });
});

describe("a refund file against the promise on chain", () => {
  const promise = {
    school: file.school,
    code: file.code,
    source: sourceId(file.office),
    family: file.family,
    amount: file.amount,
    termEnd: file.termEnd,
  };

  it("has nothing to report when all six fields agree", () => {
    expect(compareRefundFile(file, promise)).toEqual([]);
  });

  it.each([
    ["code", { code: "ab".repeat(32) }, /code/],
    ["school", { school: account() }, /another school/],
    ["office", { source: sourceId("yy-other") }, /another visa office/],
    ["family", { family: account() }, /another family account/],
    ["amount", { amount: 200_000_000n }, /25\.00.*20\.00/],
    ["termEnd", { termEnd: 1_830_086_400 }, /ends/],
  ])("reports a different %s in one clear sentence", (field, change, sentence) => {
    const found = compareRefundFile(file, { ...promise, ...change });
    expect(found).toHaveLength(1);
    expect(found[0]!.field).toBe(field);
    expect(found[0]!.message).toMatch(sentence);
    expectNoSecret(found[0]!.message);
  });

  it("reports every difference at once", () => {
    const other = { ...promise, amount: 1n, family: account() };
    expect(compareRefundFile(file, other).map(({ field }) => field)).toEqual(["family", "amount"]);
  });
});
