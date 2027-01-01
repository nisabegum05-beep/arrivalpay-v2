import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import type { Start } from "../examples/cards.ts";
import { isCalm } from "../ui/calm.ts";
import { newListeners } from "./listeners.ts";
import { directionBetween, type Page, pageAt, type RolePage } from "./route.ts";

type PageModule = {
  default: ComponentType;
  /** Runs before the page is shown, so that its first picture is already the right one. */
  enter?: (start?: Start) => void;
  /** Does the slow part of a demo before the visitor asks for it. */
  getReady?: () => void;
};
/** The address is part of it: two payment links are two pages. */
export type Shown = { page: Page; address: string; Screen: ComponentType };

const TITLES: Record<Page, string> = {
  home: "ArrivalPay · Visa refused? Get your refund today",
  start: "Start a demo · ArrivalPay",
  family: "The family · ArrivalPay",
  school: "The school · ArrivalPay",
  agency: "The agency · ArrivalPay",
  checkers: "The checkers · ArrivalPay",
  student: "The student · ArrivalPay",
  pay: "A payment · ArrivalPay",
};
const person = (role: RolePage) => () => import("./people.ts").then((people) => people[role]);
/** Only the pages that use the network load the Stellar code. */
const LOADERS: Record<Page, () => Promise<PageModule>> = {
  home: () => import("../home/Home.tsx"),
  start: () => import("../start/page.ts"),
  family: person("family"),
  school: person("school"),
  agency: person("agency"),
  checkers: person("checkers"),
  student: person("student"),
  pay: () => import("../pay/page.ts"),
};
const loaded = new Map<Page, PageModule>();
const { tell, subscribe } = newListeners();
let shown: Shown | undefined;

export function load(page: Page): Promise<PageModule> {
  const known = loaded.get(page);
  if (known) return Promise.resolve(known);
  return LOADERS[page]().then((module) => {
    loaded.set(page, module);
    return module;
  });
}

export { subscribe };
export const shownPage = () => shown!;

/** Shows the page of the address that the tab was opened with. */
export async function openFirstPage(): Promise<void> {
  history.scrollRestoration = "manual";
  const showAddress = () => show(pageAt(location.pathname));
  addEventListener("popstate", () => void showAddress());
  await showAddress();
}

/** `start` begins this example on the page that opens. */
export async function navigate(address: string, start?: Start): Promise<void> {
  const page = pageAt(new URL(address, location.href).pathname);
  // Loaded first: when that fails, the address must not have changed.
  await load(page);
  history.pushState(null, "", address);
  await show(page, start);
}

async function show(page: Page, start?: Start): Promise<void> {
  const { default: Screen, enter } = await load(page);
  const before = shown?.page;
  const change = () => {
    enter?.(start);
    shown = { page, address: location.href, Screen };
    document.title = TITLES[page];
    flushSync(tell);
    scrollTo(0, 0);
    goToPart();
  };
  if (!before || !("startViewTransition" in document) || isCalm()) return change();
  document.documentElement.dataset.direction = directionBetween(before, page);
  const transition = document.startViewTransition(change);
  // Turning the phone can end the animation early. The page has changed all the same.
  transition.ready.catch(() => undefined);
  await transition.updateCallbackDone;
}

/**
 * Goes to the part that the address names. Only the first page has such parts: on the page of a payment, the
 * same place of the address holds the request.
 */
export function goToPart(): void {
  if (shown?.page === "home") document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

/** What a visitor does to move the page. */
const MOVES = ["wheel", "touchstart", "keydown"];

/**
 * Goes to the part when the page has just been drawn, and once more when the letters have come: they change
 * the height of everything above it. Nobody who has moved on is pulled back.
 */
export function openPart(): void {
  goToPart();
  const waiting = new AbortController();
  const { signal } = waiting;
  for (const move of MOVES)
    addEventListener(move, () => waiting.abort(), { signal, passive: true });
  void document.fonts.ready.then(() => {
    if (!signal.aborted) goToPart();
    waiting.abort();
  });
}
