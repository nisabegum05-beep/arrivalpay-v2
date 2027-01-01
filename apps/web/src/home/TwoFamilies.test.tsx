import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import facts from "../../../../docs/FACTS.md?raw";
import { words } from "../testing/demo-state.ts";
import Home from "./Home.tsx";
import { PROOFS, transactionPage } from "./proofs.ts";
import { TwoFamilies } from "./TwoFamilies.tsx";

const html = renderToStaticMarkup(<TwoFamilies />);
const sides = html
  .split("<li")
  .slice(1)
  .map((side) => side.slice(0, side.indexOf("</li>")));
const [real, ours] = sides as [string, string];

describe("two families, one refusal", () => {
  it("tells the real case with its source", () => {
    expect(words(real)).toContain("A real case in Ireland");
    expect(words(real)).toContain(
      "Refusal reported in June 2025. On 22 April 2026, the €2,810 had not arrived, although the school said that it had been sent.",
    );
    const [, source = ""] = /href="([^"]+)"/.exec(real) ?? [];
    expect(facts).toContain(`(${source})`);
    expect(source).toContain("rte.ie");
  });

  it("tells our side as what it is: a demo with test money", () => {
    expect(words(ours)).toContain("With ArrivalPay, on the test network");
    expect(words(ours)).toContain(
      "The refund arrived 5.7 seconds after the second check of the visa list.",
    );
    expect(words(ours)).toContain("test dollars");
    const [, hash] = PROOFS[0]!.steps.find(([what]) => what === "The family is paid 25")!;
    expect(ours).toContain(`href="${transactionPage(hash)}"`);
  });

  it("keeps the two sides apart", () => {
    expect(sides).toHaveLength(2);
    expect(words(real)).not.toMatch(/seconds|test/);
    expect(words(ours)).not.toMatch(/€|RTÉ|Ireland/);
    expect(words(html)).toContain(
      "The first is a real case. The second is our demo with test money, and it needs a published list and enough ready money.",
    );
    // On a phone one stands below the other.
    expect(words(html)).not.toMatch(/left|right/);
  });

  it("describes both drawings to somebody who does not see them", () => {
    const labels = sides.map((side) => /role="img" aria-label="([^"]+)"/.exec(side)?.[1]);
    expect(labels).toEqual([
      "A mouse family of three waits next to a calendar. Its wallet is empty.",
      "The same family cheers. Its wallet holds 25 test dollars.",
    ]);
  });

  it("stands between the solution and what else can happen", () => {
    const names = [...renderToStaticMarkup(<Home />).matchAll(/<section[^>]*="([\w-]+)"/g)];
    const order = names.map(([, name]) => name);
    expect(order.indexOf("two-families")).toBe(order.indexOf("solution") + 1);
    expect(order.indexOf("two-families")).toBe(order.indexOf("what-if") - 1);
  });
});
