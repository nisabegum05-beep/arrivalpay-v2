import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Facts } from "../demo/facts.ts";
import {
  demoState,
  HASH,
  numbersOf,
  repaid,
  signed,
  TECHNICAL_WORDS,
  UNIT,
  words,
} from "../testing/demo-state.ts";
import { StudentScreen } from "./StudentScreen.tsx";

type More = Parameters<typeof demoState>[1];
function screen(change: Partial<Facts>, more?: More): string {
  const state = demoState({ confirmations: 2, ...change }, more);
  return renderToStaticMarkup(<StudentScreen demo={{ state, linkTo: () => "" }} />);
}
const balances = { family: 25n * UNIT, school: 75n * UNIT, agent: 0n, student: 0n };
const approved = { ...signed, status: "Closed" } as const;
const asked = { id: "support", hash: HASH } as const;

describe("the screen of the student", () => {
  it("offers the new school after the refund, paid by the family", () => {
    const html = screen({ promise: repaid, balances });
    expect(words(html)).toContain("Demo merchant: new school");
    expect(words(html)).toContain("Open it as your family");
    expect(numbersOf(html)).toEqual({ "you have": "0", "your family has": "25" });
  });

  it("offers the first payments only after the family has sent money", () => {
    const first = words(screen({ promise: approved }, { example: "approved" }));
    expect(first).toContain("Money from the family");
    expect(first).not.toContain("tram and metro");
    const then = words(screen({ promise: approved }, { example: "approved", log: [asked] }));
    expect(then).toContain("tram and metro");
    expect(then).toContain("phone shop");
  });

  it("says what one link is for", () => {
    expect(words(screen({ promise: approved }, { example: "approved" }))).toContain(
      "until when it can be paid. It is for one payment.",
    );
  });

  it("marks what is paid with a word and its proof", () => {
    const html = screen({ promise: approved }, { example: "approved", log: [asked] });
    expect(html).toMatch(/<title>Paid<\/title>/);
    expect(html).toContain(HASH);
  });

  it.each<[string, Partial<Facts>, More?]>([
    ["nothing is decided", { confirmations: 0 }],
    ["the refund is back", { promise: repaid, balances }],
    ["the visa is approved", { promise: approved }, { example: "approved", log: [asked] }],
  ])("has no technical word when %s", (_when, change, more) => {
    expect(words(screen(change, more))).not.toMatch(TECHNICAL_WORDS);
  });
});
