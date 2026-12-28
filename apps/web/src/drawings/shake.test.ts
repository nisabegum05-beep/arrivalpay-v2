import { expect, it } from "vitest";
import { shake } from "./shake.ts";

const PATH = "M10 20C30 40 50 60 -70 80";
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

it("moves every point a little and keeps the drawing", () => {
  const shaken = numbers(shake(PATH, 1, 2));
  expect(shaken).toHaveLength(8);
  numbers(PATH).forEach((value, index) => {
    expect(Math.abs(shaken[index]! - value)).toBeLessThanOrEqual(2);
  });
  expect(shake(PATH, 1)).not.toBe(PATH);
});

it("moves the same path the same way, so that a line and its filling stay together", () => {
  expect(shake(PATH, 1)).toBe(shake(PATH, 1));
  expect(shake(PATH, 1)).not.toBe(shake(PATH, 2));
});

it("leaves an arc alone, because its flags are no points", () => {
  const arc = "M0 -23A23 23 0 1 0 0.1 -23Z";
  expect(shake(arc, 2)).toBe(arc);
});
