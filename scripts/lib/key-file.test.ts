import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Keypair } from "@stellar/stellar-sdk";
import { expect, it } from "vitest";
import { KEYS_FOLDER, saveKeys } from "./key-file.ts";

it("saves keys outside the repository, readable only by their owner, and never replaces a file", () => {
  const folder = join(mkdtempSync(join(tmpdir(), "keys-")), "inner");
  try {
    const keys = { agent: Keypair.random() };
    saveKeys("one", keys, folder);
    expect(statSync(folder).mode & 0o777).toBe(0o700);
    expect(statSync(join(folder, "one.json")).mode & 0o777).toBe(0o600);
    const saved = readFileSync(join(folder, "one.json"), "utf8");
    expect(saved).toContain(keys.agent.publicKey());
    expect(() => saveKeys("one", { agent: Keypair.random() }, folder)).toThrow(/already/);
    expect(readFileSync(join(folder, "one.json"), "utf8")).toBe(saved);
    expect(readdirSync(folder)).toEqual(["one.json"]);
  } finally {
    rmSync(resolve(folder, ".."), { recursive: true });
  }
  expect(KEYS_FOLDER.startsWith(resolve(import.meta.dirname, "../.."))).toBe(false);
});
