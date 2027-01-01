import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MoneyJar } from "../drawings/MoneyJar.tsx";
import { words } from "../testing/demo-state.ts";
import { agencyNumbers, FIRST_NUMBERS, jarFace } from "./agency-numbers.ts";
import { AgencyNumbers, Sums } from "./AgencyNumbers.tsx";

const html = renderToStaticMarkup(<AgencyNumbers />);
const page = words(html).replaceAll("&#x27;", "'");
const drawn = (changed: Partial<typeof FIRST_NUMBERS>) => {
  const numbers = { ...FIRST_NUMBERS, ...changed };
  return renderToStaticMarkup(<Sums numbers={numbers} {...agencyNumbers(numbers)} />);
};
const sums = (changed: Partial<typeof FIRST_NUMBERS>) =>
  words(drawn(changed)).replaceAll("&#x27;", "'");

describe("the numbers of an agency", () => {
  it("can be opened with an address of its own", () => {
    expect(html).toContain('id="agency-numbers"');
  });

  it("names every field, and starts with the numbers of the README", () => {
    const fields = [...html.matchAll(/<label[^>]*>(.*?)<\/label>/g)].map(([, field = ""]) => [
      words(field).trim(),
      /value="(\d+)"/.exec(field)?.[1],
    ]);
    expect(fields).toEqual([
      ["Students", "100"],
      ["Refused (%)", "44"],
      ["Refund for each (€)", "2500"],
      ["Ready money (€)", "25000"],
      ["Refused at the same time", "15"],
      ["Share of refunds that schools never repay (%)", "5"],
    ]);
  });

  it("shows what the first numbers come to", () => {
    expect(page).toMatch(/It earns from 56 approved students €6,720/);
    expect(page).toMatch(/It pays first for 44 refused students €110,000/);
    expect(page).toMatch(/Schools never repay, at your 5% €5,500/);
    expect(page).toMatch(/The agency keeps €1,220/);
    expect(page).toContain("It breaks even when schools repay 93.9% of the refunds.");
    expect(page).toMatch(/Paid at once: 10/);
    expect(page).toMatch(/Waiting: 5, and €12,500 stays on record as a debt/);
  });

  it("says plainly that the agency loses", () => {
    expect(sums({ unpaidPercent: 10 })).toMatch(/The agency loses €4,280/);
    expect(sums({ unpaidPercent: 10 })).not.toMatch(/keeps|-/);
  });

  it("names no point of breaking even when there is none", () => {
    const shown = sums({ refusedPercent: 0 });
    expect(shown).toContain("With these numbers, it can't lose more than it earns.");
    expect(shown).not.toMatch(/breaks even|NaN|Infinity/);
  });

  it.each([
    ["the first numbers", {}, 0.78],
    ["everything is repaid", { unpaidPercent: 0 }, 1],
    ["nothing is repaid", { unpaidPercent: 100 }, 0],
    ["there was no ready money", { readyMoney: 0 }, 0],
  ])("fills the jar with the ready money that is left when %s", (_, changed, level) => {
    expect(drawn(changed)).toContain(`style="--level:${level}"`);
  });

  it("lets the jar smile only while the agency keeps something", () => {
    const [keeps, loses] = [drawn({}), drawn({ unpaidPercent: 10 })].map(faceOf);
    expect(keeps).toBe(faceOf(renderToStaticMarkup(<MoneyJar mood="happy" level={1} />)));
    expect(loses).toBe(faceOf(renderToStaticMarkup(<MoneyJar mood="worried" level={1} />)));
    expect(keeps).not.toBe(loses);
  });

  it("shows another face of the jar at every touch, and only faces that fit the result", () => {
    const faces = (left: number) => [0, 1, 2, 3].map((touches) => jarFace(left, touches));
    expect(faces(1_220)).toEqual(["happy", "smug", "calm", "happy"]);
    expect(faces(0)).toEqual(faces(1_220));
    expect(faces(-4_280)).toEqual(["worried", "crying", "worried", "crying"]);
  });

  it("lets the jar be touched with the keyboard, too", () => {
    expect(html).toMatch(/<button[^>]*aria-label="Touch the jar"/);
  });

  it("speaks of one student as one", () => {
    expect(sums({ students: 2, refusedPercent: 50 })).toMatch(
      /1 approved student €.*1 refused student €/,
    );
  });
});

/** Only the face, in the first of the three pictures: the rest differs by how full the jar is. */
function faceOf(html: string) {
  const face = html.slice(html.indexOf("translate(264 344)"));
  return face.slice(0, face.indexOf('class="frame"'));
}
