import { useSyncExternalStore } from "react";
import { newListeners } from "../app/listeners.ts";
import { navigate, shownPage } from "../app/navigation.ts";
import { ROLE_PAGES, type RolePage } from "../app/route.ts";
import type { Start } from "../examples/cards.ts";
import { Demo } from "./demo.ts";
import { EXAMPLES } from "./examples.ts";
import { canPlay, Play } from "./play.ts";
import { forgetDemo, loadDemo } from "./storage.ts";

/** The demo of this tab. It is not part of a page, because the visitor moves between pages. */
let current: Demo | undefined;
/** Does the steps for a visitor who watches. After a reload the visitor does them. */
let play: Play | undefined;
const { tell, subscribe } = newListeners();

/** Makes new accounts and a new contract for this example. An earlier demo of the tab ends. */
export function startDemo(start: Start): void {
  const { example, wallet } = start;
  play?.stop();
  current?.stop();
  forgetDemo();
  const demo = new Demo(EXAMPLES[example], tell, { wallet });
  const played = canPlay(start) ? new Play(demo, openPerson, tell) : undefined;
  [current, play] = [demo, played];
  void demo.setUp().then(() => played?.run());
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

/** Undefined while nothing is played. */
export function usePlay(): Play | undefined {
  const view = useSyncExternalStore(subscribe, () => play?.view);
  return view && play;
}

/** Not for a visitor who has left the demo, for example for the first page. */
async function openPerson(page: RolePage): Promise<boolean> {
  const { page: shown } = shownPage();
  if (!ROLE_PAGES.some((role) => role === shown)) return false;
  if (shown === page) return true;
  return navigate(`/${page}`).then(
    () => true,
    () => false,
  );
}
