import { describe, expect, it } from "vitest";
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

describe("a list that grows without days", () => {
  const pages = [{ address: "https://visa.example/denied", title: "Denied", result: "Refused" }];
  const growing = { ...VALID, listType: "cumulative", pages };

  it("names its pages and the result that each of them stands for", () => {
    expect(parseVisaSource(growing)).toEqual(growing);
    for (const changes of [
      { address: "http://visa.example/denied" },
      { title: "" },
      { result: "Denied" },
    ])
      expect(() => parseVisaSource({ ...growing, pages: [{ ...pages[0], ...changes }] })).toThrow(
        '"pages"',
      );
    expect(() => parseVisaSource({ ...growing, pages: undefined })).toThrow(/pages/);
    expect(() => parseVisaSource({ ...VALID, pages })).toThrow(/pages/);
  });

  it("can never move money", () => {
    expect(() => parseVisaSource({ ...growing, movesMoney: true })).toThrow(/cannot move money/);
  });
});

it("rejects a misspelled field and a value that is not an object", () => {
  expect(() => parseVisaSource({ ...VALID, moveMoney: true })).toThrow('"moveMoney"');
  expect(() => parseVisaSource(null)).toThrow(/object/);
});
