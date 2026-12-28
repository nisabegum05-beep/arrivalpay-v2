import { expect, it } from "vitest";
import { flight } from "./flight.ts";

const highest = (frames: ReturnType<typeof flight>) =>
  Math.min(...frames.map(({ transform }) => Number(/, (-?[\d.]+)px/.exec(transform)![1])));

it("flies in a bow from the ready money to the family", () => {
  const frames = flight([900, 400], [300, 500]);
  expect(frames[0]!.transform).toContain("translate(900px, 400px)");
  expect(frames.at(-1)!.transform).toContain("translate(300px, 500px)");
  expect(highest(frames)).toBeLessThan(400);
});

it("flies low over a short way, so that it stays in a small picture", () => {
  expect(highest(flight([100, 400], [300, 400]))).toBeGreaterThan(340);
});

it("looks where it flies", () => {
  expect(flight([900, 400], [300, 500])[0]!.transform).toContain("scaleX(-1)");
  expect(flight([300, 400], [900, 500])[0]!.transform).toContain("scaleX(1)");
});
