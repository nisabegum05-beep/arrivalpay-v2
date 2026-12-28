import { describe, expect, it } from "vitest";
import facts from "../../../../docs/FACTS.md?raw";
import { GOAL, PROBLEM, SOLUTION } from "./words.ts";

const story = facts.replace(/^> ?/gm, "").replace(/\s+/g, " ");

describe("the product story on the first page", () => {
  it.each([
    ["Problem", PROBLEM],
    ["Solution", SOLUTION],
    ["Where we're going", GOAL],
  ])("has the exact words of the facts: %s", (name, sentences) => {
    expect(story).toContain(`**${name}:** ${sentences.join(" ")} `);
  });
});
