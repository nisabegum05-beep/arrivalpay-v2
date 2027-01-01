import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { words } from "../../testing/demo-state.ts";
import { CheckedLine, Results } from "./CheckedLine.tsx";
import { Proofs } from "../Proofs.tsx";

const HASH = "a".repeat(64);

it("offers the check, and claims no result before it is pressed", () => {
  const html = renderToStaticMarkup(<Proofs />);
  expect(html).toMatch(/<button[^>]*>.*?Check on Stellar now.*?<\/button>/);
  expect(html).not.toContain('class="checked"');
  expect(words(html)).not.toMatch(/Correct|match|did not answer/);
});

it.each([
  ["true", "Correct"],
  ["false", "Does not match"],
  ["unknown", "Stellar did not answer"],
] as const)("shows %s next to its transaction only", (state, sentence) => {
  const line = (hash: string) =>
    renderToStaticMarkup(
      <Results value={new Map([[HASH, { state }]])}>
        <CheckedLine hash={hash} />
      </Results>,
    );
  expect(line(HASH)).toContain(`data-state="${state}"`);
  expect(words(line(HASH)).trim()).toBe(sentence);
  expect(line("b".repeat(64))).toBe("");
});
