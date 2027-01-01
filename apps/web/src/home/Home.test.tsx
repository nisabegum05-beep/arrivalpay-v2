import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { words } from "../testing/demo-state.ts";
import { AGENCIES, SCHOOLS } from "./audience.ts";
import Home from "./Home.tsx";
import { REAL_LISTS } from "./proofs.ts";
import { GOAL, PROBLEM, SOLUTION } from "./words.ts";

const page = words(renderToStaticMarkup(<Home />)).replaceAll("&#x27;", "'");

describe("the first page", () => {
  it("says in its first words which refund it is about", () => {
    const [, headline = ""] = /<h1[^>]*>(.*?)<\/h1>/.exec(renderToStaticMarkup(<Home />)) ?? [];
    expect(words(headline).trim()).toBe("Visa refused? Get your refund today");
  });

  it("tells the problem, then the solution, then the goal", () => {
    // The opening above it says the solution in short.
    const story = page.slice(page.indexOf(PROBLEM[0]));
    const places = [...PROBLEM, ...SOLUTION, ...GOAL].map((sentence) => story.indexOf(sentence));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((one, other) => one - other));
  });

  it("shows other countries between the problem and the solution", () => {
    const sections = [...renderToStaticMarkup(<Home />).matchAll(/<section[^>]*="([\w-]+)"/g)];
    const names = sections.map(([, name]) => name);
    expect(names.indexOf("cases")).toBe(names.indexOf("problem") + 1);
    expect(names.indexOf("cases")).toBe(names.indexOf("solution") - 1);
  });

  it("claims nothing that is not true", () => {
    expect(page).not.toMatch(/trustless|guarantee|insur|automatic|government.verified|real USDC/i);
    expect(page).not.toMatch(/every country|any school|worldwide|everywhere/i);
  });

  it("says about new countries only what was shown", () => {
    const sentence = "Any country whose visa office publishes its decisions can be added.";
    expect(page).toContain(sentence);
    expect(page.replace(sentence, "")).not.toMatch(/any country/i);
  });

  it("keeps what works apart from what is next", () => {
    expect(page).toMatch(/Works today means on a test network, with test money and made-up people/);
    const board = renderToStaticMarkup(<Home />).matchAll(/<li data-status=.*?<\/li>/g);
    expect([...board].map(([row]) => words(row).trim())).toEqual([
      "A refund after a refused visa Works today",
      "The next application, paid from the refund Works today",
      "Money from the family Works today",
      "First payments in a new city Works today",
      "Signing with your own wallet Works today",
      "Real schools, agencies and sellers Next",
      "School fees in instalments Next",
      "Local money, in and out Next",
    ]);
  });

  it("says once what this demo is", () => {
    expect(page.match(/About this demo/g)).toHaveLength(1);
    expect(page).toMatch(/you play them all/);
  });

  it("shows a student who crawls next to the problem, and a thumbs-up next to the refund", () => {
    const html = renderToStaticMarkup(<Home />);
    const part = (id: string) => html.split("<section").find((text) => text.includes(`id="${id}"`));
    expect(part("problem")).toContain('class="doodle crawling"');
    expect(part("who-gains")).toContain('class="doodle thumbs-up"');
  });

  it.each([
    ["The agency", AGENCIES],
    ["The school", SCHOOLS],
  ])("says next to %s why it takes part, with the report", (name, report) => {
    const item = cardOf(name);
    expect(words(item)).toContain(report.text);
    expect(item).toContain(`href="${report.href}"`);
  });

  it("says what the school gains after a refusal, and does not promise it a place on a list", () => {
    const own = words(cardOf("The school")).replace(SCHOOLS.text, "");
    expect(own).toContain("ready money can refund the family before the school pays");
    expect(own).not.toMatch(/\blist\b/);
  });

  it("shows the real lists of both example countries below the transactions of the demo", () => {
    for (const { office, text } of REAL_LISTS) {
      expect(page).toContain(office);
      expect(page.replaceAll("\u00a0", " ")).toContain(text);
    }
    expect(page.indexOf("Something goes wrong")).toBeLessThan(page.indexOf(REAL_LISTS[0]!.office));
  });

  it("links the code", () => {
    const html = renderToStaticMarkup(<Home />);
    expect(html).toContain('href="https://github.com/nisabegum05-beep/arrivalpay-v2"');
  });

  it("offers the own wallet as a button at the start and at the end, and says that none is needed", () => {
    const html = renderToStaticMarkup(<Home />);
    const buttons = html.match(/<a class="button second[^>]*href="\/start".*?<\/a>/g) ?? [];
    expect(buttons.map((button) => words(button).trim())).toEqual([
      "Use your own wallet",
      "Use your own wallet",
    ]);
    expect(page.match(/No wallet needed\./g)).toHaveLength(2);
    expect(page).toMatch(
      /Start demo Play it for me No wallet needed\. [^.]+\. Use your own wallet/,
    );
  });

  it("lets the words and a student fall beside the transactions, and keeps the sentences", () => {
    const html = renderToStaticMarkup(<Home />);
    const proofs = html.slice(html.indexOf('aria-labelledby="proofs"'));
    expect(proofs.slice(0, proofs.indexOf("</section>"))).toContain('class="doodle falling"');
    expect(proofs.match(/class="pours"/g)!.length).toBeGreaterThan(30);
    expect(page.replaceAll("\u00a0", " ")).toContain(
      "Every step can be looked up These transactions are from one run of our demo on 27 December 2026. When you try it, you get your own.",
    );
  });

  it("lets the student fall from one part of the solution to the next", () => {
    const html = renderToStaticMarkup(<Home />);
    const parts = html.slice(html.indexOf('class="parts"'), html.indexOf('class="scene"'));
    const falls = parts
      .split("<li")
      .slice(1)
      .map((part) => part.includes("doodle falling"));
    expect(falls).toEqual([true, true, true, false]);
  });

  it("lets the paper plane be thrown, with the keyboard, too", () => {
    const html = renderToStaticMarkup(<Home />);
    expect(html).toMatch(/<button[^>]*aria-label="Throw the paper plane"/);
    expect(page).toContain("What the family has before and after one press of a button.");
  });

  it("draws a line under a word of every headline", () => {
    const lines = renderToStaticMarkup(<Home />).matchAll(/class="underlined">([^<]*)<svg/g);
    expect([...lines].map(([, word]) => word)).toEqual([
      "today",
      "before",
      "other countries",
      "promise",
      "one refusal",
      "if…",
      "gets",
      "earn",
      "refused",
      "looked up",
      "decision",
    ]);
  });

  it("starts each of the four examples", () => {
    const html = renderToStaticMarkup(<Home />);
    for (const id of ["refused", "approved", "too-low", "late"])
      expect(html).toMatch(new RegExp(`data-(example|start)="${id}"`));
  });
});

/** The card of one side in "What each side gets". */
function cardOf(name: string) {
  const html = renderToStaticMarkup(<Home />);
  const card = html.slice(html.indexOf(`${name} <em>`));
  return card.slice(0, card.indexOf("</li>"));
}
