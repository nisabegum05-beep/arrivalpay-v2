import { describe, expect, it } from "vitest";
import { addMark, type Mark, pushOf } from "./push.ts";

/** A hand that moves by so many pixels with every message of the device. */
const moves = (count: number, everyMs: number, dx: number, dy: number) =>
  Array.from({ length: count }, (_, index) => ({
    x: index * dx,
    y: index * dy,
    time: 1_000 + index * everyMs,
  })).reduce<Mark[]>(addMark, []);

describe("how the hand throws", () => {
  it("is as fast as the last moves", () => {
    const { x, y } = pushOf(moves(12, 10, -5, 2), 1_112)!;
    expect(x).toBeCloseTo(-500);
    expect(y).toBeCloseTo(200);
  });

  it("forgets what the hand did before", () => {
    const back = moves(30, 10, 5, 0).map((mark) => ({ ...mark, time: mark.time - 1_000 }));
    const marks = [...back, ...moves(12, 10, -5, 2)].reduce<Mark[]>(addMark, []);
    expect(pushOf(marks, 1_112)!.x).toBeCloseTo(-500);
  });

  it("works on a slow device, too, which tells only a few moves", () => {
    expect(pushOf(moves(6, 67, -12, -15), 1_402)!.x).toBeCloseTo(-12 / 0.067);
  });

  it("is nothing when the hand stood still, moved very slowly or only pressed", () => {
    expect(pushOf(moves(6, 10, -12, -15), 1_400)).toBeUndefined();
    expect(pushOf(moves(12, 10, 0.1, 0), 1_112)).toBeUndefined();
    expect(pushOf(moves(1, 10, 0, 0), 1_010)).toBeUndefined();
  });
});
