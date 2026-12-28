import { describe, expect, it } from "vitest";
import { FRAME_MS, glide, NOSE } from "./glide.ts";

const WINDOWS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];
const DIRECTIONS = Array.from({ length: 16 }, (_, index) => (index * Math.PI) / 8);
const SPEEDS = [150, 900, 5_000];

/** From its place and from every corner of the window, into every direction, weakly and with force. */
const throws = WINDOWS.flatMap((area) => {
  const { width, height } = area;
  const home = { x: width * 0.8, y: height * 0.75 };
  const corners = [20, width - 20].flatMap((x) => [20, height - 20].map((y) => ({ x, y })));
  return [home, ...corners].flatMap((from) =>
    DIRECTIONS.flatMap((angle) =>
      SPEEDS.map((speed) => {
        const push = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
        return { from, home, area, push, moments: glide({ from, push, home, area }) };
      }),
    ),
  );
});

describe("the flight of the paper plane", () => {
  it("starts where the hand lets go, and ends where the plane belongs, as it was", () => {
    for (const { from, home, moments } of throws) {
      expect(moments[0]).toMatchObject(from);
      const { x, y, angle, roll } = moments.at(-1)!;
      expect({ x, y, roll }).toEqual({ ...home, roll: 1 });
      expect(Math.cos(angle - NOSE)).toBeCloseTo(1);
    }
  });

  it("first goes on into the direction of the throw", () => {
    for (const { from, push, moments } of throws) {
      const { x, y } = moments[6]!;
      const way = [x - from.x, y - from.y] as const;
      const inDirection = (way[0] * push.x + way[1] * push.y) / Math.hypot(push.x, push.y);
      expect(inDirection / Math.hypot(...way)).toBeGreaterThan(0.99);
    }
  });

  it("makes a loop on its way", () => {
    for (const { moments } of throws) {
      const angles = moments.map(({ angle }) => angle);
      // The nose follows the way with a short delay, so a degree or two can be missing.
      expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(0.99 * 2 * Math.PI);
    }
  });

  it("finds back by itself, in less than six seconds", () => {
    for (const { home, moments } of throws) {
      expect(moments.length * FRAME_MS).toBeLessThan(6_000);
      const { x, y } = moments.at(-2)!;
      expect(Math.hypot(x - home.x, y - home.y)).toBeLessThan(15);
    }
  });

  it("does not get lost outside of the window", () => {
    for (const { area, moments } of throws) {
      const margin = Math.min(area.width, area.height) * 0.75;
      for (const { x, y } of moments) {
        expect(x).toBeGreaterThan(-margin);
        expect(x).toBeLessThan(area.width + margin);
        expect(y).toBeGreaterThan(-margin);
        expect(y).toBeLessThan(area.height + margin);
      }
    }
  });

  it("turns without a jump", () => {
    for (const { moments } of throws)
      for (const [index, { angle }] of moments.slice(6, -1).entries())
        expect(Math.abs(moments[index + 7]!.angle - angle)).toBeLessThan(0.6);
  });
});
