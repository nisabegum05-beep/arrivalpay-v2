import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { loadListFile, loadListFiles } from "./list-file.ts";

const URL = "https://visa.example/list.pdf";
const BYTES = Uint8Array.of(1, 2, 3);

it("reads a file from a path", async () => {
  const folder = mkdtempSync(join(tmpdir(), "list-file-"));
  try {
    writeFileSync(join(folder, "list.pdf"), BYTES);
    expect(await loadListFile(join(folder, "list.pdf"))).toEqual(BYTES);
    await expect(loadListFile(join(folder, "none.pdf"))).rejects.toThrow(/could not be opened/);
  } finally {
    rmSync(folder, { recursive: true });
  }
});

it("downloads a file from an address", async () => {
  expect(await loadListFile(URL, () => Promise.resolve(new Response(BYTES)))).toEqual(BYTES);
});

it.each([
  ["the server refuses", () => Promise.resolve(new Response("no", { status: 403 })), /HTTP 403/],
  ["the network fails", () => Promise.reject(new TypeError("fetch failed")), /no answer/],
])("asks for a file path when %s", async (_, download, reason) => {
  const error = await loadListFile(URL, download).catch((e: unknown) => e as Error);
  expect((error as Error).message).toMatch(reason);
  expect((error as Error).message).toMatch(/--file <path>/);
});

it("does not download over an open connection", async () => {
  await expect(loadListFile("http://visa.example/list.pdf")).rejects.toThrow(/https/);
});

it("waits between two downloads from the same site", async () => {
  const times: number[] = [];
  const download = () => {
    times.push(Date.now());
    return Promise.resolve(new Response(BYTES));
  };
  expect(await loadListFiles([URL, URL, URL], download, 40)).toEqual([BYTES, BYTES, BYTES]);
  expect(times[2]! - times[0]!).toBeGreaterThanOrEqual(75);
});
