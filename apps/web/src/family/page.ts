import { continueDemo, startDemo } from "../demo/use-demo.ts";
import type { ExampleId } from "../examples/cards.ts";

export { FamilyPage as default } from "./FamilyPage.tsx";

/** Runs before the page is shown: a chosen example starts, and after a reload the demo goes on. */
export function enter(start?: ExampleId): void {
  if (start) startDemo(start);
  else continueDemo();
}
