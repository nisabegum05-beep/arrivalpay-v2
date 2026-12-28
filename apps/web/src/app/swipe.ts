import type { Direction } from "./route.ts";

export type Way = "sideways" | "upright";
/** Where a finger was, and when. */
export type Step = { x: number; time: number };

/** Below this it is not clear yet where a movement goes. */
const CLEAR_PX = 10;
/** This share of the window is far enough to change the page. In a wide window, a hand's width is. */
const ENOUGH = 0.22;
const HAND_PX = 120;
/** From this speed on, in pixels for each millisecond, only the direction counts. */
const FLICK = 0.4;
/** Without a page on that side, this one only gives way a little. */
const GIVE = 0.2;
/** The speed of a finger is that of its last moments. */
const MOMENT_MS = 80;

export function wayOf(x: number, y: number): Way | undefined {
  if (Math.max(Math.abs(x), Math.abs(y)) < CLEAR_PX) return undefined;
  return Math.abs(x) > Math.abs(y) ? "sideways" : "upright";
}

/** A page that moves to the left makes room for the one on the right. */
export function directionOf(distance: number): Direction {
  return distance < 0 ? "forward" : "back";
}

export function isFarEnough(distance: number, width: number): boolean {
  return Math.abs(distance) >= Math.min(width * ENOUGH, HAND_PX);
}

/** Whether the page changes when the hand lets go now. */
export function changesPage(end: { distance: number; speed: number; width: number }): boolean {
  const { distance, speed, width } = end;
  if (Math.abs(speed) >= FLICK) return Math.sign(speed) === Math.sign(distance);
  return isFarEnough(distance, width);
}

/** How far the page goes with the hand. */
export function followed(distance: number, hasNeighbour: boolean): number {
  return hasNeighbour ? distance : distance * GIVE;
}

export function speedAt(steps: readonly Step[], now: number): number {
  const recent = steps.filter(({ time }) => now - time <= MOMENT_MS);
  const first = recent[0];
  const last = recent.at(-1);
  if (!first || !last || first.time === last.time) return 0;
  return (last.x - first.x) / (last.time - first.time);
}
