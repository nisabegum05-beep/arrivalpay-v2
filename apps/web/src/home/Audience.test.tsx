import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import facts from "../../../../docs/FACTS.md?raw";
import { words } from "../testing/demo-state.ts";
import { Audience } from "./Audience.tsx";
import { AGENCIES, HELD_BACK, PAID_FIRST, QUOTE, SCHOOLS } from "./audience.ts";

const html = renderToStaticMarkup(<Audience />);
const [band = "", note = ""] = html.split("<dialog");
const EXAMPLES = [...PAID_FIRST, ...HELD_BACK];

describe("who it is for", () => {
  it("says it in a large sentence that can be pressed", () => {
    const button = /<h2[^>]*><button[^>]*aria-haspopup="dialog"[^>]*>(.*?)<\/button><\/h2>/.exec(
      band,
    );
    expect(words(button?.[1] ?? "")).toMatch(
      /^For students moving abroad for language school, high school or university\./,
    );
  });

  it("names the two countries as the first examples, not as the only ones", () => {
    expect(words(band)).toContain("Ireland and Czechia are our first two examples.");
  });

  it("tells on the note who they are, what a refusal does to them, and what changes", () => {
    const parts = ["They pay first", "After a refusal, they wait", "With ArrivalPay"];
    const places = parts.map((part) => words(note).indexOf(part));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((one, other) => one - other));
  });

  it("promises a payment only as long as the ready money covers it", () => {
    expect(words(note)).toMatch(/paid from the ready money, as long as it covers the refund/);
    expect(words(note)).toMatch(/test network, with test money and made-up people/);
  });

  it("gives both countries the same weight", () => {
    for (const examples of [PAID_FIRST, HELD_BACK])
      expect(examples.map(({ country }) => country)).toEqual(["Ireland", "Czechia"]);
  });
});

describe("what the note reports", () => {
  it.each([...EXAMPLES, AGENCIES, { ...QUOTE, text: `${QUOTE.text} ${QUOTE.from}` }])(
    "$source: is one of the facts, with the same numbers",
    ({ text, source, href }) => {
      const row = facts
        .split("\n")
        .find((line) => line.includes(`[${source}](${href})`) && sameNumbers(text, line));
      expect(row, text).toBeDefined();
      expect(note).toContain(`href="${href}"`);
    },
  );

  it("says about the school on the first page what the facts say", () => {
    const what =
      "official list of approved courses after it failed to refund students whose visas were refused";
    const row = facts
      .split("\n")
      .find((line) => line.includes(`[${SCHOOLS.source}](${SCHOOLS.href})`));
    expect(row).toContain(what);
    expect(SCHOOLS.text).toContain(what);
  });

  it("says of the quoted amount that it is what the student had paid", () => {
    expect(QUOTE.from).toMatch(/^A student who paid €2,540 /);
  });

  it("quotes word for word", () => {
    expect(facts).toContain(`"${QUOTE.text.replace(/\.$/, "")}"`);
  });
});

function sameNumbers(text: string, row: string) {
  const numbers = text.match(/\d[\d,.]*\d|\d+/g) ?? [];
  return numbers.every((number) => row.includes(number));
}
