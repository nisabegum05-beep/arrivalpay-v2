import { listPeriod, readVisaList } from "@arrivalpay/core";
import { describe, expect, it } from "vitest";
import { loadVisaSource } from "./visa-sources.ts";
import { describeWitness, type SavedList, witness } from "./witness.ts";

const DAYS = { firstDay: "2026-06-13", lastDay: "2026-06-20" };
/** Made-up numbers: every third application is refused. */
const NUMBERS = Array.from({ length: 9 }, (_, i) => String(70_000_000 + i * 37));
const TEXT = NUMBERS.map((n, i) => `${n} ${i % 3 === 0 ? "Refused" : "Approved"}`).join("\n");
const FILE = new TextEncoder().encode(TEXT);
const ANOTHER = new TextEncoder().encode(TEXT.replace("Refused", "Approved"));
const WRONG = "ab".repeat(32);
const NOW = new Date("2026-12-31T13:00:00.000Z");

const list = await readVisaList(
  loadVisaSource("test-ie"),
  FILE,
  listPeriod(DAYS.firstDay, DAYS.lastDay),
);
const SAVED: SavedList = {
  office: "test-ie",
  file: "https://visa.example/made-up.txt",
  ...DAYS,
  fileSha256: list.data.fileSha256,
  root: list.data.root,
  id: list.id,
};

type Body = ConstructorParameters<typeof Response>[0];
const answers = (body: Body, status = 200) => Promise.resolve(new Response(body, { status }));
const run = (saved: Partial<SavedList> = {}, download = () => answers(FILE), confirmations = 2) =>
  witness({ ...SAVED, ...saved }, () => Promise.resolve(confirmations), { download, now: NOW });

/** The sentence of a check that has to stop. No sentence may hold a number of the list. */
async function failure(...options: Parameters<typeof run>): Promise<string> {
  const result = await run(...options).catch((error: unknown) => error as Error);
  if (!(result instanceof Error)) throw new Error("This check should have stopped.");
  expect(NUMBERS.filter((number) => result.message.includes(number))).toEqual([]);
  return result.message;
}

describe("the witness of a published list", () => {
  it("records what it downloaded, and that it is the confirmed list", async () => {
    expect(await run()).toEqual({
      address: SAVED.file,
      downloadedAt: "2026-12-31T13:00:00.000Z",
      fileSha256: SAVED.fileSha256,
      root: SAVED.root,
      listId: SAVED.id,
      decisions: 9,
      approved: 6,
      refused: 3,
      confirmations: 2,
    });
  });

  it("shows no application number in its output and its record", async () => {
    const record = await run();
    const shown = describeWitness(record) + JSON.stringify(record);
    expect(shown).toContain("9 (6 approved, 3 refused)");
    expect(NUMBERS.filter((number) => shown.includes(number))).toEqual([]);
  });

  it("stops at another file", async () => {
    const message = await failure({}, () => answers(ANOTHER));
    expect(message).toContain("another file");
    expect(message).not.toContain("could not be downloaded");
  });

  it("stops at another root", async () => {
    expect(await failure({ root: WRONG })).toContain("another root");
  });

  it("stops at another list id", async () => {
    expect(await failure({ id: WRONG })).toContain("another list id");
  });

  it("stops when fewer than two checkers confirmed the list", async () => {
    expect(await failure({}, undefined, 1)).toContain("Only 1 of 3 checkers confirmed this list");
  });

  it.each([
    ["was removed", () => answers("gone", 404), "HTTP 404"],
    ["does not arrive", () => Promise.reject(new TypeError("fetch failed")), "no answer"],
    ["is replaced by a web page", () => answers("\n<!DOCTYPE html><p>Not found"), "a web page"],
  ])("says so when the official file %s, and not that it changed", async (_, download, reason) => {
    const message = await failure({}, download);
    expect(message).toContain("The official file could not be downloaded");
    expect(message).toContain(reason);
    expect(message).not.toContain("another file");
  });

  it("takes the list only from an address, never from a path", async () => {
    expect(await failure({ file: "saved.txt" })).toContain("must start with https://");
  });
});
