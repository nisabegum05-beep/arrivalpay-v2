import { expect, it } from "vitest";
import { parseVisaSource } from "./visa-source.ts";

const VALID = {
  id: "xx-test",
  name: "Made-up visa office",
  country: "Testland",
  officialPage: "https://visa.example/decisions",
  numberPattern: "[0-9]{8}",
  reader: "plain-text",
  officeInFile: null,
  listType: "period",
  movesMoney: false,
};

it("accepts complete settings, also without an official page", () => {
  expect(parseVisaSource(VALID)).toEqual(VALID);
  expect(parseVisaSource({ ...VALID, officialPage: null }).officialPage).toBeNull();
});

it.each([
  ["id", "XX test"],
  ["id", "../xx"],
  ["name", ""],
  ["country", undefined],
  ["officialPage", "http://visa.example"],
  ["numberPattern", "[0-9"],
  ["reader", 1],
  ["officeInFile", ""],
  ["officeInFile", undefined],
  ["listType", "weekly"],
  ["movesMoney", "no"],
])("rejects a wrong %s: %j", (field, value) => {
  expect(() => parseVisaSource({ ...VALID, [field]: value })).toThrow(`"${field}"`);
});

it("rejects a misspelled field and a value that is not an object", () => {
  expect(() => parseVisaSource({ ...VALID, moveMoney: true })).toThrow('"moveMoney"');
  expect(() => parseVisaSource(null)).toThrow(/object/);
});
