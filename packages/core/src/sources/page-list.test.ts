import { describe, expect, it } from "vitest";
import { hash } from "@stellar/stellar-sdk/base";
import { sourceId } from "../format/hashing.ts";
import { bytesToHex } from "../format/hex.ts";
import { isListed, readPageList } from "./page-list.ts";
import { madeUpPage } from "./test/made-up-page.ts";
import { readVisaList, resultFor } from "./visa-list.ts";
import { parseVisaSource } from "./visa-source.ts";

const SOURCE = parseVisaSource({
  id: "xx-growing",
  name: "Made-up consulate",
  country: "Testland",
  officialPage: null,
  numberPattern: "LOSA[0-9]{10,13}",
  reader: "czechia-html",
  officeInFile: null,
  listType: "cumulative",
  movesMoney: false,
  pages: [
    { address: "https://visa.example/approved", title: "Visa approved", result: "Approved" },
    { address: "https://visa.example/denied", title: "Visa Denied", result: "Refused" },
  ],
});
const APPROVED = ["LOSA000000000017", "LOSA&nbsp;000000001234", "LOSA0000000012345\u200B"];
const DENIED = ["LOSA 000000000042"];
const pages = (approved = APPROVED, denied = DENIED, menu?: string) => [
  madeUpPage("Visa approved", approved, menu),
  madeUpPage("Visa Denied", denied, menu),
];
const read = (files = pages()) => readPageList(SOURCE, files);

describe("a list that grows on web pages", () => {
  it("takes the result from the page and only removes spaces from a number", () => {
    const list = read();
    expect(list).toMatchObject({ source: sourceId("xx-growing"), approved: 3, refused: 1 });
    expect(list.rows).toEqual([
      { number: "LOSA000000000017", result: "Approved" },
      { number: "LOSA000000000042", result: "Refused" },
      { number: "LOSA000000001234", result: "Approved" },
      { number: "LOSA0000000012345", result: "Approved" },
    ]);
  });

  it("keeps a number that was published with a digit too few", () => {
    const list = read(pages(["LOSA00000000017"]));
    expect(list.rows).toContainEqual({ number: "LOSA00000000017", result: "Approved" });
    expect(() => read(pages(APPROVED, DENIED, "LOSA00000000099"))).toThrow(/structure/);
  });

  it("has the hash of its sorted rows, whatever else changes on the pages", () => {
    const text = `LOSA000000000017 Approved
LOSA000000000042 Refused
LOSA000000001234 Approved
LOSA0000000012345 Approved
`;
    const expected = bytesToHex(hash(new TextEncoder().encode(text)));
    expect(read().textSha256).toBe(expected);
    const other = pages([...APPROVED].reverse(), [...DENIED, ...DENIED], "Another menu");
    expect(read(other)).toEqual(read());
    expect(read(pages(APPROVED, ["LOSA000000000043"])).textSha256).not.toBe(expected);
  });

  it("can say whether a row is in it, and nothing about a number that is not", () => {
    const list = read();
    expect(isListed(list, { number: "LOSA000000000042", result: "Refused" })).toBe(true);
    expect(isListed(list, { number: "LOSA000000000042", result: "Approved" })).toBe(false);
    expect(isListed(list, { number: "LOSA999999999999", result: "Refused" })).toBe(false);
    expect(resultFor(list, "LOSA999999999999")).toBe("NotListed");
  });

  it("is never read as the list of some days, which could settle a promise", async () => {
    const file = new TextEncoder().encode("LOSA000000000042 Refused");
    await expect(readVisaList(SOURCE, file, { start: 0, end: 86_400 })).rejects.toThrow(
      /without the days.*only be checked/,
    );
  });
});

describe("pages that changed", () => {
  const change = (from: string, to: string) => () => {
    const text = new TextDecoder().decode(pages()[1]);
    expect(text).toContain(from);
    return [pages()[0]!, new TextEncoder().encode(text.replaceAll(from, to))];
  };
  it.each<[string, () => Uint8Array[], RegExp]>([
    ["another title", change("Visa Denied", "Visa approved"), /Page 2.*title "Visa Denied"/],
    ["no body", change("article_body", "content"), /Page 2.*structure/],
    [
      "a second body, of which only one would be read",
      change("</article>", '</article><div class="article_body"></div>'),
      /Page 2.*structure/,
    ],
    ["no end", change("</article>", ""), /Page 2.*structure/],
    ["no rows", () => pages(APPROVED, []), /Page 2.*no application numbers/],
    ["an unknown line", () => pages(APPROVED, [...DENIED, "Pending"]), /Page 2: Line 3/],
    ["a number that is too long", () => pages(["LOSA00000000001234"]), /Page 1: Line 2/],
    ["a number that is too short", () => pages(["LOSA000001234"]), /Page 1: Line 2/],
    ["a number of another office", () => pages(["ANKA000000000042"]), /Page 1: Number 1/],
    ["two numbers in a line", () => pages([`${DENIED[0]} ${APPROVED[0]}`]), /Page 1: Line 2/],
    [
      "a number outside the body",
      () => pages(APPROVED, DENIED, "LOSA000000000099"),
      /Page 1.*structure/,
    ],
    ["both results for one number", () => pages(DENIED), /different results/],
    ["a page that is missing", () => pages().slice(0, 1), /2 pages/],
  ])("stop the reading with a sentence without a number: %s", (_, files, sentence) => {
    const error = (() => {
      try {
        read(files());
      } catch (e) {
        return String(e);
      }
    })();
    expect(error).toMatch(sentence);
    expect(error).not.toMatch(/0042|1234|0017|0099/);
  });
});
