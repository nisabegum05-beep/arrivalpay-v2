import { describe, expect, it } from "vitest";
import facts from "../../../../docs/FACTS.md?raw";
import { CONTRACT, PROOFS, transactionPage } from "./proofs.ts";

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
