import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { words } from "../testing/demo-state.ts";
import Home from "./Home.tsx";
import { GOAL, PROBLEM, SOLUTION } from "./words.ts";

const page = words(renderToStaticMarkup(<Home />)).replaceAll("&#x27;", "'");

describe("the first page", () => {
  it("tells the problem, then the solution, then the goal", () => {
    // The opening above it says the solution in short.
    const story = page.slice(page.indexOf(PROBLEM[0]));
    const places = [...PROBLEM, ...SOLUTION, ...GOAL].map((sentence) => story.indexOf(sentence));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((one, other) => one - other));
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
    for (const goal of ["School fees in instalments", "Local money, in and out"])
      expect(page).toMatch(new RegExp(`${goal} Next`));
  });

  it("says once what this demo is", () => {
    expect(page.match(/About this demo/g)).toHaveLength(1);
    expect(page).toMatch(/you play them all/);
  });

  it("starts each of the four examples", () => {
    const html = renderToStaticMarkup(<Home />);
    for (const id of ["refused", "approved", "too-low", "late"])
      expect(html).toMatch(new RegExp(`data-(example|start)="${id}"`));
  });
});
