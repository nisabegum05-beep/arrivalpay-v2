import { describe, expect, it } from "vitest";
import { changesPage, directionOf, followed, speedAt, wayOf } from "./swipe.ts";

const PHONE = 390;
const LAPTOP = 1440;

describe("where a movement goes", () => {
  it.each([
    [4, 3, undefined],
    [-12, 5, "sideways"],
    [12, -5, "sideways"],
    [5, 12, "upright"],
    // The browser scrolls such a movement, so the page must not follow it as well.
    [12, 12, "upright"],
  ])("%s across and %s down is %s", (x, y, way) => {
    expect(wayOf(x, y)).toBe(way);
  });
});

describe("letting go", () => {
  it.each([
    ["after a short way", -60, 0, PHONE, false],
    ["after about a quarter of a phone", -90, 0, PHONE, true],
    ["after the same way on a laptop", -90, 0, LAPTOP, false],
    ["after a hand's width on a laptop", 125, 0, LAPTOP, true],
    ["with a flick", -40, -0.45, PHONE, true],
    ["with a slow finger", -40, -0.35, PHONE, false],
    ["with a flick to the other side", 40, 0.9, PHONE, true],
    ["with a flick back", -200, 0.9, PHONE, false],
  ])("%s", (_when, distance, speed, width, changes) => {
    expect(changesPage({ distance, speed, width })).toBe(changes);
  });
});

it("brings in the page on the right when this one moves to the left", () => {
  expect(directionOf(-30)).toBe("forward");
  expect(directionOf(30)).toBe("back");
});

it("lets the page follow the hand, and give way only a little when there is none beside it", () => {
  expect(followed(-80, true)).toBe(-80);
  expect(followed(80, false)).toBe(16);
});

describe("the speed of a finger", () => {
  const step = (x: number, time: number) => ({ x, time });

  it("is that of the last moments", () => {
    const slowThenFast = [step(0, 0), step(10, 400), step(10, 1_000), step(-20, 1_040)];
    expect(speedAt(slowThenFast, 1_045)).toBeCloseTo(-0.75);
  });
  it("is nothing when the finger rested before it left", () => {
    expect(speedAt([step(0, 0), step(-90, 60)], 400)).toBe(0);
  });
  it("is nothing after a single step", () => {
    expect(speedAt([step(5, 100)], 101)).toBe(0);
    expect(speedAt([], 101)).toBe(0);
  });
});
