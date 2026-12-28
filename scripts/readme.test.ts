import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(resolve(root, file), "utf8");
const readme = read("README.md");
const facts = read("docs/FACTS.md");
/** What the first group of `pattern` finds in the README, each only once. */
const found = (pattern: RegExp) => [
  ...new Set([...readme.matchAll(pattern)].map(([, text]) => text!)),
];

describe("README", () => {
  it("links only to files that exist", () => {
    const files = found(/(?:\]\(|src="|srcset="|href=")(?!https?:)([^)"\s]+)/g);
    expect(files).toContain("docs/LIMITS.md");
    expect(files.filter((file) => !existsSync(resolve(root, file)))).toEqual([]);
  });

  it("names only commands that exist", () => {
    const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    const commands = found(/npm run ([a-z:]+)/g);
    expect(commands).toContain("demo");
    expect(commands.filter((command) => !(command in scripts))).toEqual([]);
  });

  it("takes every transaction, contract, film and number of tests from docs/FACTS.md", () => {
    const onChain = found(/testnet\/(?:tx|contract)\/(\w+)/g);
    expect(onChain.length).toBeGreaterThan(10);
    const films = found(/(https:\/\/x\.com\/[^)"\s]+)/g);
    expect(films).toHaveLength(1);
    expect([...onChain, ...films].filter((link) => !facts.includes(link))).toEqual([]);
    for (const count of found(/(\d+) (?:TypeScript|contract) (?:and|tests)/g))
      expect(facts).toContain(`${count} tests passed`);
  });

  it("says when a family is paid, and hides nothing", () => {
    expect(readme).toContain("as long as the ready money covers it");
    expect(readme).not.toMatch(/trustless|guarantee|insurance|automatic|government-verified/i);
    expect(readme).not.toContain("<!--");
  });
});
