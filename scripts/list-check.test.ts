import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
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
  for (const { number } of vector.rows) expect(output).not.toContain(number);
});

it("prints only the reason when a list is contradictory", () => {
  const text = "00000042 Refused\n00000042 Approved";
  const { status, output } = check(text, "--source", "test-ie", ...DAYS);
  expect(status).toBe(1);
  expect(output.trim()).toBe("Rows 1 and 2 give different results for the same application.");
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
