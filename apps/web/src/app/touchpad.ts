import { isFarEnough, type Way, wayOf } from "./swipe.ts";

/** After so long without a message, the fingers and their momentum are at rest. */
export const QUIET_MS = 150;
/** By then the fingers have left and the new page stands still. */
const CHANGE_MS = 500;
/** Momentum only gets weaker. A step that is so much larger comes from the fingers. */
const STRONGER = 3;
const STRONGER_PX = 6;

export type Wheel = Pick<WheelEvent, "deltaX" | "deltaY" | "timeStamp">;
/** One push of the fingers, gathered from the many small messages that a touchpad sends for it. */
export type Push = {
  /** How far the page was pushed. Below zero is to the left. */
  x: number;
  y: number;
  way?: Way;
  lastAt: number;
  /** When this push changed the page. All that it sends afterwards is momentum. */
  changedAt?: number;
  /** The smallest step since then. */
  weakest: number;
};
export const NO_PUSH: Push = { x: 0, y: 0, lastAt: -Infinity, weakest: Infinity };

export function addWheel(push: Push, wheel: Wheel, width: number): Push {
  const { deltaX, deltaY, timeStamp } = wheel;
  const before = isNewPush(push, wheel) ? NO_PUSH : push;
  if (before.changedAt !== undefined)
    return { ...before, lastAt: timeStamp, weakest: Math.min(before.weakest, Math.abs(deltaX)) };
  const x = before.x - deltaX;
  const y = before.y - deltaY;
  const way = before.way ?? wayOf(x, y);
  const isChange = way === "sideways" && isFarEnough(x, width);
  return { ...before, x, y, way, lastAt: timeStamp, changedAt: isChange ? timeStamp : undefined };
}

function isNewPush({ lastAt, changedAt, weakest }: Push, { deltaX, timeStamp }: Wheel): boolean {
  const isQuiet = timeStamp - lastAt > QUIET_MS;
  if (changedAt === undefined) return isQuiet;
  // The browser is busy with the new page, so a pause between two messages means nothing.
  if (timeStamp - changedAt < CHANGE_MS) return false;
  return isQuiet || Math.abs(deltaX) > weakest * STRONGER + STRONGER_PX;
}
