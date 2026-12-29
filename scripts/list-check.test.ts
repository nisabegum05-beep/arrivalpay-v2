import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { madeUpPage } from "../packages/core/src/sources/test/made-up-page.ts";
import vectors from "../test-vectors/byte-format.json" with { type: "json" };

const SCRIPT = resolve(import.meta.dirname, "list-check.ts");
const DAYS = ["--start", "2026-12-28", "--end", "2026-12-28"];
const vector = vectors.lists.find(({ id }) => id === "test-ie")!;

let folder: string;
beforeAll(() => (folder = mkdtempSync(join(tmpdir(), "list-check-"))));
afterAll(() => rmSync(folder, { recursive: true }));

function check(text: string, ...options: string[]) {
  const path = join(folder, "list.txt");
  writeFileSync(path, text);
  const run = spawnSync(process.execPath, [SCRIPT, "--file", path, ...options], {
    encoding: "utf8",
  });
  return { status: run.status, output: run.stdout + run.stderr };
}

it("prints the counts, the root and the list id, but no application number", () => {
  const text = vector.rows.map((row) => `${row.number} ${row.result}`).join("\n");
  const { status, output } = check(text, "--source", "test-ie", ...DAYS);
  expect(status).toBe(0);
  expect(output).toMatch(/5 \(3 approved, 2 refused\)/);
  expect(output).toContain(vector.root);
  expect(output).toMatch(/List id +[0-9a-f]{64}/);
  expect(output).toMatch(/Check +5 of 5 rows proven, 5 of 5 rejected with the answer changed/);
  for (const { number } of vector.rows) expect(output).not.toContain(number);
});

it("prints only the reason when a list is contradictory", () => {
  const text = "00000042 Refused\n00000042 Approved";
  const { status, output } = check(text, "--source", "test-ie", ...DAYS);
  expect(status).toBe(1);
  expect(output.trim()).toBe("Rows 1 and 2 give different results for the same application.");
});

describe("a list that grows on web pages", () => {
  const approved = madeUpPage("Long term visa approved", ["LOSA000000000017"]);
  const short = madeUpPage("Short term visa approved", ["LOSA 000000001234"]);
  const denied = madeUpPage("Visa Denied", ["LOSA000000000042"]);

  function checkPages(...pages: Uint8Array[]) {
    const files = pages.flatMap((page, index) => {
      const path = join(folder, `page-${index}.html`);
      writeFileSync(path, page);
      return ["--file", path];
    });
    const options = [SCRIPT, "--source", "cz-losangeles", ...files];
    const run = spawnSync(process.execPath, options, { encoding: "utf8" });
    return { status: run.status, output: run.stdout + run.stderr };
  }

  it("is only checked, row by row, and no application number is printed", () => {
    const { status, output } = checkPages(approved, short, denied);
    expect(status).toBe(0);
    expect(output).toMatch(/Rows +3 \(2 approved, 1 refused\)/);
    expect(output).toMatch(/Use +real list, only checked/);
    expect(output).toMatch(/Check +3 of 3 rows proven, 3 of 3 rejected with the answer changed/);
    expect(output).not.toMatch(/List id|LOSA|0{4}/);
  });

  it("stops when the pages come in another order or one is missing", () => {
    expect(checkPages(denied, approved, short)).toMatchObject({ status: 1 });
    expect(checkPages(approved, short).output.trim()).toMatch(/3 pages/);
  });
});

it("explains its options when one is missing or unknown", () => {
  for (const options of [
    ["--source", "test-ie"],
    ["--sorce", "test-ie", ...DAYS],
  ]) {
    const { status, output } = check("", ...options);
    expect(status).toBe(1);
    expect(output).toMatch(/npm run list:check -- --source <id> --file <path or address>/);
  }
});
