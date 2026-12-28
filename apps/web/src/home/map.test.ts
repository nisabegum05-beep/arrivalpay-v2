import { describe, expect, it } from "vitest";
import { alongRoute, MAP, placeNear, PLACES, START } from "./map.ts";

describe.each(["refused", "approved"] as const)("the way to the example %s", (id) => {
  const points = alongRoute(id);

  it("begins where the student waits and ends in the country", () => {
    expect(points[0]).toEqual(START);
    expect(points.at(-1)).toEqual(PLACES[id].at);
  });

  it("stays on the map and always goes on to the right, because the student runs that way", () => {
    points.forEach(([x, y], index) => {
      expect(x).toBeGreaterThan(index === 0 ? 0 : points[index - 1]![0]);
      expect(x).toBeLessThan(MAP.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(MAP.height);
    });
  });

  it("is found when the student is dropped on it or close to it", () => {
    const [x, y] = PLACES[id].at;
    expect(placeNear([x, y])).toBe(id);
    expect(placeNear([x + (id === "refused" ? -25 : 25), y + 20])).toBe(id);
  });
});

it("finds no country where the student waits or on the other side of the map", () => {
  expect(placeNear(START)).toBeUndefined();
  expect(placeNear([1200, 600])).toBeUndefined();
});
