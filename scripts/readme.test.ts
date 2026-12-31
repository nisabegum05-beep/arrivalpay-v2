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
    expect(files).toContain("docs/INTERVIEWS.md");
    const isMissing = (file: string) => !existsSync(resolve(root, file.split("#")[0]!));
    expect(files.filter(isMissing)).toEqual([]);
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
    expect(readme).toContain("https://arrivalpay.vercel.app/arrivalpay-demo.mp4");
    expect(existsSync(resolve(root, "apps/web/public/arrivalpay-demo.mp4"))).toBe(true);
    expect([...onChain, ...films].filter((link) => !facts.includes(link))).toEqual([]);
    for (const count of found(/(\d+) (?:TypeScript|contract) (?:and|tests)/g))
      expect(facts).toContain(`${count} tests passed`);
  });

  it("adds up its measured numbers from the rows of docs/FACTS.md", () => {
    const lists = [
      ...facts.matchAll(/^\| (?:Czech consulate|Irish embassy), [^|]+\|[^|]+\| (\d+) /gm),
    ];
    expect(lists).toHaveLength(3);
    const rows = lists.reduce((sum, [, count]) => sum + Number(count), 0).toLocaleString("en-US");
    expect(readme).toContain(`**${rows} of ${rows}**`);
    expect(readme).toContain(`**${rows} of ${rows} rejected**`);
    const feeOf = (who: string) => {
      const [, fee] = facts.split(`| ${who}`)[1]!.split("|");
      return Number(fee);
    };
    const steps = [
      "The school, for a promise",
      "The checker who confirms a list first",
      "The checker who confirms it second",
      "Whoever proves the refusal",
      "The school, for repaying the agent",
    ];
    const fees = steps.reduce((sum, who) => sum + feeOf(who), 0);
    expect(readme).toContain(
      `**${fees.toFixed(2)} XLM in all, and the family doesn't have to pay any of it**`,
    );
  });

  it("links only to transactions that npm run verify:evidence asks about, and the other way round", () => {
    const claims = JSON.parse(read("config/evidence.json")) as { transaction: string }[];
    const asked = claims.map(({ transaction }) => transaction);
    expect(asked.sort()).toEqual(found(/testnet\/tx\/(\w+)/g).sort());
  });

  it("names each contract test with the line where it starts", () => {
    const tests = [...readme.matchAll(/\[Test\]\((contracts\/[^#)]+)#L(\d+) "(\w+)"\)/g)];
    expect(tests).toHaveLength(7);
    for (const [, file, line, name] of tests)
      expect(read(file!).split("\n")[Number(line) - 1]).toBe(`fn ${name}() {`);
  });

  it("says when a family is paid, and hides nothing", () => {
    expect(readme).toContain("as long as the ready money covers it");
    expect(readme).not.toMatch(/trustless|guarantee|insurance|automatic|government-verified/i);
    expect(readme).not.toContain("<!--");
  });
});
