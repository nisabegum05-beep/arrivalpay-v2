import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import {
  createRefundFile,
  isRowInList,
  LIST_READERS,
  listPeriod,
  merkleProof,
  PAGE_READERS,
  readVisaList,
  sourceId,
} from "@arrivalpay/core";
import type { ListReader, ListRow, PageList } from "@arrivalpay/core";
import type { RefundClient } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { loadPlaces } from "./places.ts";
import { loadVisaSource, SOURCES_FOLDER } from "./visa-sources.ts";

const ROOT = resolve(import.meta.dirname, "../..");
const ids = readdirSync(SOURCES_FOLDER).map((file) => basename(file, ".json"));

describe("the settings in config/sources", () => {
  it.each(ids)("%s are valid and name an existing reader", (id) => {
    const source = loadVisaSource(id);
    expect(source.id).toBe(id);
    expect(Object.keys(source.pages ? PAGE_READERS : LIST_READERS)).toContain(source.reader);
  });

  it("let only the made-up offices move money", () => {
    const moving = ids.filter((id) => loadVisaSource(id).movesMoney);
    expect(moving.sort()).toEqual(["test-cz", "test-ie"]);
  });

  it("hold the name that an Irish office writes on its lists", () => {
    const names = ids.map((id) => loadVisaSource(id)).filter((s) => s.reader === "ireland-pdf");
    expect(names.length).toBeGreaterThan(1);
    for (const { id, officeInFile } of names) expect(id).toBe(`ie-${officeInFile?.toLowerCase()}`);
  });

  it("keep the growing list of a real consulate away from money", () => {
    const source = loadVisaSource("cz-losangeles");
    expect(sourceId(source.id)).toBe(
      "6bb7e4f2beba97abccd5afbaf52d934991724f6acd43d7132fc365c9acdf42d2",
    );
    expect(source).toMatchObject({ listType: "cumulative", movesMoney: false });
    expect(() => createRefundFile(source, {} as never)).toThrow(/only be checked/);
    // @ts-expect-error A list without days has nothing that a checker could confirm on chain.
    const confirm = (client: RefundClient, list: PageList) => client.confirmList(list);
    expect(confirm).toBeDefined();
  });

  it("are listed when an office is unknown, and a path is not an office", () => {
    expect(() => loadVisaSource("ie-nowhere")).toThrow(/ie-ankara/);
    expect(() => loadVisaSource("../sources/test-ie")).toThrow(/test-ie/);
  });
});

describe("a new country", () => {
  it("needs only a settings file and a reader", async () => {
    const folder = mkdtempSync(join(tmpdir(), "sources-"));
    const settings = {
      id: "xx-example",
      name: "Made-up visa office",
      country: "Testland",
      officialPage: null,
      numberPattern: "TL[0-9]{4}",
      reader: "testland-csv",
      officeInFile: null,
      listType: "period",
      movesMoney: false,
    };
    const testlandCsv: ListReader = (file) =>
      Promise.resolve({
        rows: new TextDecoder()
          .decode(file)
          .split("\n")
          .map((line): ListRow => {
            const [answer, number] = line.split(";");
            return { number: number!, result: answer === "granted" ? "Approved" : "Refused" };
          }),
      });
    try {
      writeFileSync(join(folder, "xx-example.json"), JSON.stringify(settings));
      const source = loadVisaSource("xx-example", folder);
      const file = new TextEncoder().encode("granted;TL0001\nrejected;TL0002\ngranted;TL0003");
      const period = listPeriod("2027-01-04", "2027-01-10");
      const readers = { "testland-csv": testlandCsv };

      const list = await readVisaList(source, file, period, readers);
      expect(list).toMatchObject({ approved: 2, refused: 1 });
      const proof = merkleProof(list.data.source, list.rows, "TL0002");
      const row: ListRow = { number: "TL0002", result: "Refused" };
      expect(isRowInList(list.data.source, list.data.root, row, proof)).toBe(true);
    } finally {
      rmSync(folder, { recursive: true });
    }
  });

  it("needs no change elsewhere: shared code names no country, city, office or reader", () => {
    const names = ids
      .map((id) => loadVisaSource(id))
      .flatMap((s) => [s.id, s.country, s.reader, ...(s.officeInFile ? [s.officeInFile] : [])]);
    // Adjectives do not contain the name of the country, so they are listed here.
    const cities = loadPlaces().places.map(({ id }) => id);
    const words = [...new Set([...names, ...cities, "Irish", "Czech"])];
    const isShared = (path: string) =>
      /\.(ts|rs)$/.test(path) &&
      !/\.test\.ts$|\/test\/|\/sources\/readers\/|node_modules/.test(path);
    const files = ["packages", "contracts/arrivalpay/src"].flatMap((folder) =>
      readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })
        .map((path) => join(folder, path))
        .filter(isShared),
    );
    expect(files.length).toBeGreaterThan(20);
    const found = files.flatMap((path) => {
      const text = readFileSync(join(ROOT, path), "utf8").toLowerCase();
      return words.filter((word) => text.includes(word.toLowerCase())).map((w) => `${path}: ${w}`);
    });
    expect(found).toEqual([]);
  });
});
