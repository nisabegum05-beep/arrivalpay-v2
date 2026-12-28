import type { Point } from "./glide.ts";

/** Where the hand was, and when. */
export type Mark = Point & { time: number };

/** The hand is as fast as in its last moments, in milliseconds. */
const LAST_MOMENTS = 90;
/** After so long without a move the hand stood still. */
const STILL_AFTER = 140;
/** In pixels per second. Something slower only lets go. */
const SLOWEST_THROW = 60;

/** Keeps the last moments, and always the move before: a slow device tells only a few. */
export function addMark(marks: readonly Mark[], mark: Mark): Mark[] {
  const isRecent = ({ time }: Mark) => mark.time - time < LAST_MOMENTS;
  return [...marks.filter((one) => isRecent(one) || one === marks.at(-1)), mark];
}

/** How fast and where to the hand throws, in pixels per second. Nothing when it only lets go. */
export function pushOf(marks: readonly Mark[], letGoAt: number): Point | undefined {
  const [first, last] = [marks[0], marks.at(-1)];
  if (!first || !last || first === last || letGoAt - last.time > STILL_AFTER) return undefined;
  const seconds = (last.time - first.time) / 1_000;
  const push = { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
  return Math.hypot(push.x, push.y) < SLOWEST_THROW ? undefined : push;
}
