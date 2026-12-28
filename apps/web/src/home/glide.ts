/** A place in the window, in pixels. */
export type Point = { x: number; y: number };
/** One picture of the flight. */
export type Moment = Point & {
  /** Where the nose points, in radians, clockwise from the right. A loop goes on counting. */
  angle: number;
  /** 1 is upright with the nose to the right, -1 is upright with the nose to the left. */
  roll: number;
};
type Throw = {
  from: Point;
  /** How fast and where to it was thrown, in pixels per second. */
  push: Point;
  home: Point;
  area: { width: number; height: number };
};

export const FRAME_MS = 1_000 / 60;
const FRAME = FRAME_MS / 1_000;
/** Where the nose points in the drawing. */
export const NOSE = -0.57;

const FULL_TURN = 2 * Math.PI;
/** Seconds: straight on after the throw, then the longest way out, and the longest way home. */
const STRAIGHT = 0.16;
const LONGEST_WAY_OUT = 1.4;
const LONGEST_WAY_HOME = 2.9;
/** Shares of the smaller side of the window. */
const CURVE = 0.19;
const LOOP = 0.13;
const LANDING = 0.3;
/** Close enough to put it down, in pixels. */
const THERE = 9;

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);
/** The shortest turn with the same result, to the left or to the right. */
const shortest = (turn: number) => Math.atan2(Math.sin(turn), Math.cos(turn));
const distance = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);

/**
 * All pictures of a flight: on in the direction of the throw, over to the other side of the window,
 * once around in a loop, and back to its place. It steers like a real glider, with a smallest curve.
 */
export function glide({ from, push, home, area }: Throw): Moment[] {
  const size = Math.min(area.width, area.height);
  const cruise = 320 + 0.6 * size;
  const otherSide = {
    x: area.width * (home.x > area.width / 2 ? 0.25 : 0.75),
    y: area.height * 0.34,
  };
  const plane = new Glider(from, push, cruise);

  for (let time = 0; time < LONGEST_WAY_OUT; time += FRAME) {
    if (time > STRAIGHT && distance(plane.at, otherSide) < size * CURVE) break;
    plane.fly(time < STRAIGHT ? 0 : plane.turnTo(otherSide, cruise / (size * CURVE)));
  }
  // Always upwards, whichever way it flies.
  const upwards = Math.cos(plane.heading) > 0 ? -1 : 1;
  const inLoop = (cruise / (size * LOOP)) * FRAME;
  for (let turned = 0; turned < FULL_TURN; turned += inLoop) plane.fly(upwards * inLoop, "loop");

  for (let time = 0; time < LONGEST_WAY_HOME && distance(plane.at, home) > THERE; time += FRAME) {
    const nearness = clamp(1 - distance(plane.at, home) / (size * LANDING), 0, 1);
    // Turns more and more sharply. Otherwise it could circle around its place for ever.
    const sharpness = (cruise / (size * CURVE)) * (1 + 1.5 * time);
    plane.fly(plane.turnTo(home, sharpness), nearness);
  }
  plane.land(home);
  return plane.moments;
}

/** How near it is to its place, from 0 to 1. In a loop it does not roll. */
type Stage = number | "loop";

class Glider {
  readonly moments: Moment[];
  heading: number;
  /** The nose of the drawing, counted on from where the landing began, so that it never jumps. */
  #restingNose?: number;
  #speed: number;
  readonly #cruise: number;

  constructor(from: Point, push: Point, cruise: number) {
    this.moments = [{ ...from, angle: NOSE, roll: 1 }];
    this.heading = NOSE + shortest(Math.atan2(push.y, push.x) - NOSE);
    this.#cruise = cruise;
    this.#speed = clamp(Math.hypot(push.x, push.y), cruise, 2 * cruise);
  }

  get at(): Moment {
    return this.moments.at(-1)!;
  }

  turnTo({ x, y }: Point, sharpness: number): number {
    const wanted = shortest(Math.atan2(y - this.at.y, x - this.at.x) - this.heading);
    return clamp(wanted, -sharpness * FRAME, sharpness * FRAME);
  }

  fly(turn: number, stage: Stage = 0) {
    const nearness = stage === "loop" ? 0 : stage;
    const { x, y, angle, roll } = this.at;
    this.heading += turn;
    this.#speed += (this.#cruise * (1 - 0.65 * nearness) - this.#speed) * 0.08;
    const way = this.#speed * FRAME;
    // The nose follows the way. Shortly before the landing it goes up, as in the drawing.
    if (nearness > 0) this.#restingNose ??= this.heading + shortest(NOSE - this.heading);
    const nose = this.heading + ((this.#restingNose ?? this.heading) - this.heading) * nearness;
    const upright = nearness > 0.3 || Math.cos(this.heading) > 0 ? 1 : -1;
    this.moments.push({
      x: x + Math.cos(this.heading) * way,
      y: y + Math.sin(this.heading) * way,
      angle: angle + (nose - angle) * 0.5,
      roll: stage === "loop" ? roll : roll + clamp(upright - roll, -0.14, 0.14),
    });
  }

  land(home: Point) {
    const { angle } = this.at;
    this.moments.push({ ...home, angle: angle + shortest(NOSE - angle), roll: 1 });
  }
}
