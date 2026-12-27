import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { findFilesWithSecrets } from "./secret-scan.ts";

// Built at run time so that this file does not contain a match itself.
const FAKE_SECRET = "S" + "A2".repeat(27) + "B";

let repo: string;
const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, stdio: "pipe" });
const write = (name: string, text: string) => writeFileSync(join(repo, name), text);

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "secret-scan-"));
  git("init", "-q");
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

it("reports nothing for a clean repository", () => {
  write("public.txt", `G${FAKE_SECRET.slice(1).toLowerCase()}`);
  expect(findFilesWithSecrets(repo)).toEqual([]);
});

it("returns only the paths of tracked and untracked files that hold a key", () => {
  write("tracked.txt", `key=${FAKE_SECRET}\n`);
  git("add", "tracked.txt");
  write("untracked öğrenci.txt", FAKE_SECRET);
  expect(findFilesWithSecrets(repo)).toEqual(["tracked.txt", "untracked öğrenci.txt"]);
});

it("finds a staged key even after the working copy was cleaned or deleted", () => {
  write("cleaned.txt", FAKE_SECRET);
  write("deleted.txt", FAKE_SECRET);
  git("add", ".");
  write("cleaned.txt", "nothing here");
  rmSync(join(repo, "deleted.txt"));
  expect(findFilesWithSecrets(repo)).toEqual(["cleaned.txt", "deleted.txt"]);
});

it("skips files that git ignores, because they cannot be committed by accident", () => {
  write(".gitignore", ".env\n");
  write(".env", FAKE_SECRET);
  expect(findFilesWithSecrets(repo)).toEqual([]);
});

it("fails loudly when git cannot search, instead of reporting a clean result", () => {
  rmSync(join(repo, ".git"), { recursive: true });
  expect(() => findFilesWithSecrets(repo)).toThrow();
});
