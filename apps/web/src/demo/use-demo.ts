import { useSyncExternalStore } from "react";
import type { ExampleId } from "../examples/cards.ts";
import { Demo } from "./demo.ts";
import { EXAMPLES } from "./examples.ts";
import { forgetDemo, loadDemo } from "./storage.ts";

/** The demo of this tab. It is not part of a page, because the visitor moves between pages. */
let current: Demo | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

/** Makes new accounts and a new contract for this example. An earlier demo of the tab ends. */
export function startDemo(id: ExampleId): void {
  current?.stop();
  forgetDemo();
  current = new Demo(EXAMPLES[id], tell);
  void current.setUp();
}

/** Goes on after a reload with what the tab kept. */
export function continueDemo(): void {
  const saved = current ? undefined : loadDemo();
  if (!saved) return;
  current = new Demo(EXAMPLES[saved.example], tell, saved);
  void current.setUp();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Undefined while this tab has no demo. */
export function useDemo(): Demo | undefined {
  useSyncExternalStore(subscribe, () => current?.state);
  return current;
}
