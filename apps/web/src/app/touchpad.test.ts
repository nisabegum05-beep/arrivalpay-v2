import { describe, expect, it } from "vitest";
import { addWheel, NO_PUSH, type Push, type Wheel } from "./touchpad.ts";

const LAPTOP = 1440;
const FRAME_MS = 16;
/** One swipe, as a touchpad sends it: the fingers get faster and leave, then the momentum fades. */
const FINGERS = [2, 6, 14, 28, 40, 44];
const MOMENTUM = Array.from({ length: 60 }, (_, index) => Math.round(42 * 0.93 ** index));
const SWIPE = [...FINGERS, ...MOMENTUM];

const sideways = (sizes: readonly number[], start = 0): Wheel[] =>
  sizes.map((deltaX, index) => ({ deltaX, deltaY: 0, timeStamp: start + index * FRAME_MS }));

/** Every message with what is known after it. */
function follow(wheels: readonly Wheel[]): { push: Push; changes: number[] } {
  const changes: number[] = [];
  const push = wheels.reduce((before, wheel) => {
    const after = addWheel(before, wheel, LAPTOP);
    if (after.changedAt === wheel.timeStamp) changes.push(after.x);
    return after;
  }, NO_PUSH);
  return { push, changes };
}

describe("a touchpad", () => {
  it("changes one page with one swipe, however long its momentum is", () => {
    const { changes } = follow(sideways(SWIPE));
    expect(changes).toHaveLength(1);
    expect(changes[0]).toBeLessThan(-120);
  });

  it("goes to the other side with a swipe to the other side", () => {
    const { changes } = follow(sideways(SWIPE.map((size) => -size)));
    expect(changes).toHaveLength(1);
    expect(changes[0]).toBeGreaterThan(120);
  });

  it("only pulls the page with a short push", () => {
    const { push, changes } = follow(sideways([3, 10, 20, 12, 5]));
    expect(changes).toEqual([]);
    expect(push).toMatchObject({ way: "sideways", x: -50 });
  });

  it("begins again after a quiet moment", () => {
    const { push } = follow([...sideways([3, 10, 20, 12, 5]), ...sideways([15], 400)]);
    expect(push).toMatchObject({ way: "sideways", x: -15 });
  });

  it("changes a second page with a second swipe", () => {
    const { changes } = follow([...sideways(SWIPE), ...sideways(SWIPE, 2_000)]);
    expect(changes).toHaveLength(2);
  });

  it("feels a second push after a quiet moment, even a slow one", () => {
    const slow = Array.from({ length: 30 }, () => 6);
    const { changes } = follow([...sideways(SWIPE), ...sideways(slow, 2_000)]);
    expect(changes).toHaveLength(2);
  });

  it("feels a second swipe while the momentum of the first goes on", () => {
    const interrupted = sideways(SWIPE).filter(({ timeStamp }) => timeStamp < 650);
    const { changes } = follow([...interrupted, ...sideways(SWIPE, 690)]);
    expect(changes).toHaveLength(2);
  });

  it("does not take late messages of a busy browser for a second swipe", () => {
    const late = sideways(SWIPE).filter(({ timeStamp }) => timeStamp < 100 || timeStamp > 330);
    expect(follow(late).changes).toHaveLength(1);
  });

  it("leaves scrolling alone, even when the fingers drift aside", () => {
    const drifting = SWIPE.map((deltaY, index) => ({
      deltaX: Math.round(deltaY * 0.4),
      deltaY,
      timeStamp: index * FRAME_MS,
    }));
    const { push, changes } = follow(drifting);
    expect(changes).toEqual([]);
    expect(push.way).toBe("upright");
  });
});
