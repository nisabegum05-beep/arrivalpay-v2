import { resultFor } from "@arrivalpay/core";
import { expect, it } from "vitest";
import { madeUpList, periodAfter } from "./made-up-list.ts";

const office = {
  id: "xx-test",
  name: "Made-up visa office",
  country: "Testland",
  officialPage: null,
  numberPattern: "[0-9]{4}",
  reader: "plain-text",
  officeInFile: null,
  listType: "period",
  movesMoney: true,
} as const;
const numbers = { refused: "0042", approved: "0017", other: "1234" };

it("makes a list that starts after the signature and holds each number once", async () => {
  const signedAt = 1_800_000_000;
  const list = await madeUpList(office, numbers, periodAfter(signedAt));
  expect(list.data.start).toBeGreaterThan(signedAt);
  expect(list).toMatchObject({ approved: 2, refused: 1 });
  const results = [...Object.values(numbers), "9999"].map((number) => resultFor(list, number));
  expect(results).toEqual(["Refused", "Approved", "Approved", "NotListed"]);
});

it("gives the same list again for the same days, so that a page can be opened again", async () => {
  const [first, again, later] = await Promise.all(
    [5, 5, 6].map((signedAt) => madeUpList(office, numbers, periodAfter(signedAt))),
  );
  expect(again!.id).toBe(first!.id);
  expect(later!.id).not.toBe(first!.id);
});
