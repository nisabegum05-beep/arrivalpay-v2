import { useSyncExternalStore } from "react";
import { newListeners } from "../app/listeners.ts";
import type { Start } from "../examples/cards.ts";
import { Demo } from "./demo.ts";
import { EXAMPLES } from "./examples.ts";
import { forgetDemo, loadDemo } from "./storage.ts";

/** The demo of this tab. It is not part of a page, because the visitor moves between pages. */
let current: Demo | undefined;
const { tell, subscribe } = newListeners();

/** Makes new accounts and a new contract for this example. An earlier demo of the tab ends. */
export function startDemo({ example, wallet }: Start): void {
  current?.stop();
  forgetDemo();
  current = new Demo(EXAMPLES[example], tell, { wallet });
  void current.setUp();
}

/** Goes on after a reload with what the tab kept. */
export function continueDemo(): void {
  const saved = current ? undefined : loadDemo();
  if (!saved) return;
  current = new Demo(EXAMPLES[saved.example], tell, { wallet: saved.wallet, saved });
  void current.setUp();
}

/** Undefined while this tab has no demo. */
export function useDemo(): Demo | undefined {
  useSyncExternalStore(subscribe, () => current?.state);
  return current;
}
