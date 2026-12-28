import type { Start } from "../examples/cards.ts";
import { continueDemo, startDemo } from "./use-demo.ts";

/** Runs before a page is shown: a chosen example starts, and after a reload the demo goes on. */
export function enter(start?: Start): void {
  if (start) startDemo(start);
  else continueDemo();
}
