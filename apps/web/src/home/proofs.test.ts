import { describe, expect, it } from "vitest";
import czechia from "../../../../config/sources/cz-losangeles.json" with { type: "json" };
import facts from "../../../../docs/FACTS.md?raw";
import { CONTRACT, PROOFS, REAL_LISTS, transactionPage } from "./proofs.ts";

const demo = facts.slice(facts.indexOf("## Transactions of the demo"));

describe("the proofs on the first page", () => {
  it.each(PROOFS.flatMap(({ steps }) => steps))("%s: is one of the facts", (_, hash) => {
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(demo).toContain(`(${transactionPage(hash)})`);
  });

  it("shows every transaction once", () => {
    const hashes = PROOFS.flatMap(({ steps }) => steps.map(([, hash]) => hash));
    expect(new Set(hashes).size).toBe(hashes.length);
  });

  it("links the contract that stays", () => {
    expect(facts).toContain(`[Deployment](${transactionPage(CONTRACT)})`);
  });
});

describe("the real lists on the first page", () => {
  const [ireland, consulate] = REAL_LISTS;
  const rowWith = (...parts: string[]) =>
    facts.split("\n").find((line) => parts.every((part) => line.includes(part)));

  it("shows one of each example country", () => {
    expect(REAL_LISTS.map(({ office }) => office)).toEqual([
      "Embassy of Ireland, Ankara",
      "Czech consulate, Los Angeles",
    ]);
  });

  it("links both confirmations of the list whose fingerprint is in the contract that stays", () => {
    const row = rowWith(ireland!.office, "13 to 20 June 2026", "confirmation");
    expect(ireland!.links).toHaveLength(3);
    for (const [, address] of ireland!.links.slice(0, 2)) expect(row).toContain(`(${address})`);
  });

  it("links the payment that a copy of this list opened", () => {
    const [, section] = facts.split("## A copy of a real list\n");
    const [what, address] = ireland!.links[2]!;
    expect(what).toBe("Payment from the copy");
    expect(section!.split("\n## ")[0]).toContain(`[25 TESTUSD](${address})`);
  });

  it("gives the counts and the days that were measured", () => {
    expect(ireland!.text).toMatch(/^224 decisions from 13 to 20 June 2026\./);
    expect(rowWith("| Irish embassy, Ankara", "13 to 20 June 2026", "| 224 ")).toBeDefined();
    expect(consulate!.text).toMatch(/^745 decisions on 29 December 2026\./);
    expect(rowWith("| Czech consulate, Los Angeles", "| 745 ", "29 Dec 2026")).toBeDefined();
  });

  it("links the official pages that the code reads", () => {
    expect(consulate!.links).toEqual([["Official pages", czechia.officialPage]]);
  });
});
