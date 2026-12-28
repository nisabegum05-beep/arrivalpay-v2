import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import type { Start } from "../examples/cards.ts";
import { isCalm } from "../ui/calm.ts";
import { newListeners } from "./listeners.ts";
import { type Direction, directionTo, type Page, pageAt } from "./route.ts";

type PageModule = {
  default: ComponentType;
  /** Runs before the page is shown, so that its first picture is already the right one. */
  enter?: (start?: Start) => void;
};
/** The address is part of it: two payment links are two pages. */
export type Shown = { page: Page; address: string; Screen: ComponentType };

const TITLES: Record<Page, string> = {
  home: "ArrivalPay · Get your refund today",
  start: "Start a demo · ArrivalPay",
  family: "The family · ArrivalPay",
  school: "The school · ArrivalPay",
  agency: "The agency · ArrivalPay",
  checkers: "The checkers · ArrivalPay",
  student: "The student · ArrivalPay",
  pay: "A payment · ArrivalPay",
};
/** Only the pages that use the network load the Stellar code. */
const LOADERS: Record<Page, () => Promise<PageModule>> = {
  home: () => import("../home/Home.tsx"),
  start: () => import("../start/page.ts"),
  family: () => import("../family/page.ts"),
  school: () => import("../school/page.ts"),
  agency: () => import("../agency/page.ts"),
  checkers: () => import("../checkers/page.ts"),
  student: () => import("../student/page.ts"),
  pay: () => import("../pay/page.ts"),
};
const loaded = new Map<Page, PageModule>();
const { tell, subscribe } = newListeners();
let shown: Shown | undefined;
let position = 0;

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
  position = positionInHistory();
  history.replaceState({ position }, "");
  addEventListener("popstate", () => void goBackOrForward());
  await show(pageAt(location.pathname));
}

/** `start` begins this example on the page that opens. */
export async function navigate(address: string, start?: Start): Promise<void> {
  const page = pageAt(new URL(address, location.href).pathname);
  // Loaded first: when that fails, the address must not have changed.
  await load(page);
  position += 1;
  history.pushState({ position }, "", address);
  await show(page, "forward", start);
}

async function goBackOrForward(): Promise<void> {
  const direction = directionTo(position, positionInHistory());
  position = positionInHistory();
  await show(pageAt(location.pathname), direction);
}

function positionInHistory(): number {
  return (history.state as { position?: number } | null)?.position ?? 0;
}

async function show(page: Page, direction?: Direction, start?: Start): Promise<void> {
  const { default: Screen, enter } = await load(page);
  const change = () => {
    enter?.(start);
    shown = { page, address: location.href, Screen };
    document.title = TITLES[page];
    flushSync(tell);
    scrollTo(0, 0);
  };
  if (!direction || !("startViewTransition" in document) || isCalm()) return change();
  document.documentElement.dataset.direction = direction;
  const transition = document.startViewTransition(change);
  // Turning the phone can end the animation early. The page has changed all the same.
  transition.ready.catch(() => undefined);
  await transition.updateCallbackDone;
}
