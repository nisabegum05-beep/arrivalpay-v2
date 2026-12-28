import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import facts from "../../../../docs/FACTS.md?raw";
import { words } from "../testing/demo-state.ts";
import { sameNumbers } from "../testing/same-numbers.ts";
import { Cases } from "./Cases.tsx";
import { CASES, CASES_MAP } from "./cases.ts";
import type { Point } from "./map.ts";

const html = renderToStaticMarkup(<Cases />);
const countries = CASES.map(({ country }) => country);

describe("the cases around the world", () => {
  it("says that Ireland is only one example, and names it last", () => {
    expect(words(html)).toContain("Ireland is only one example.");
    expect(countries.at(-1)).toBe("Ireland");
  });

  it("shows other countries, each of them once", () => {
    expect(countries.length).toBeGreaterThan(6);
    expect(new Set(countries).size).toBe(countries.length);
  });

  it.each(CASES)("$country: is one of the facts, with the same numbers", (shown) => {
    const { country, fact, source, href } = shown;
    const rows = facts.split("\n").filter((line) => line.includes(`[${source}](${href})`));
    expect(rows.filter((row) => sameNumbers(fact, row))).not.toEqual([]);
    const card = html.split("<li").find((item) => item.includes(`<h3>${country}</h3>`));
    expect(words(card!)).toContain(fact);
    expect(card).toContain(`href="${href}"`);
  });
});

describe("the map of the cases", () => {
  /** Of a card on the narrowest map that has cards on it, in units of the map. */
  const CARD = { width: 250, height: 136 };
  /** Of a pin. It stands on its point. */
  const PIN = { width: 24, height: 37 };
  const boxOfCard = ([x, y]: Point) => ({
    left: x - CARD.width / 2,
    right: x + CARD.width / 2,
    top: y - CARD.height / 2,
    bottom: y + CARD.height / 2,
  });
  type Box = ReturnType<typeof boxOfCard>;
  const touch = (one: Box, other: Box) =>
    one.left < other.right &&
    other.left < one.right &&
    one.top < other.bottom &&
    other.top < one.bottom;

  it.each(CASES)("hides no pin and no other card with the card of $country", ({ card }) => {
    const box = boxOfCard(card);
    expect(box.left).toBeGreaterThan(0);
    expect(box.right).toBeLessThan(CASES_MAP.width);
    expect(box.top).toBeGreaterThan(0);
    expect(box.bottom).toBeLessThan(CASES_MAP.height);
    for (const { country, card: other, pin } of CASES) {
      if (other !== card) expect(touch(box, boxOfCard(other)), `card of ${country}`).toBe(false);
      const [x, y] = pin;
      const boxOfPin = {
        left: x - PIN.width / 2,
        right: x + PIN.width / 2,
        top: y - PIN.height,
        bottom: y,
      };
      expect(touch(box, boxOfPin), `pin of ${country}`).toBe(false);
    }
  });
});
