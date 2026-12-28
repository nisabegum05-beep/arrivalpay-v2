import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import type { ExampleId } from "../examples/cards.ts";
import { isCalm } from "../ui/calm.ts";
import { type Direction, directionTo, type Page, pageAt } from "./route.ts";

type PageModule = {
  default: ComponentType;
  /** Runs before the page is shown, so that its first picture is already the right one. */
  enter?: (start?: ExampleId) => void;
};
export type Shown = { page: Page; Screen: ComponentType };

const TITLES: Record<Page, string> = {
  home: "ArrivalPay · Get your refund today",
  family: "The family · ArrivalPay",
};
/** Only the pages that use the network load the Stellar code. */
const LOADERS: Record<Page, () => Promise<PageModule>> = {
  home: () => import("../home/Home.tsx"),
  family: () => import("../family/page.ts"),
};
const loaded = new Map<Page, PageModule>();
const listeners = new Set<() => void>();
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

export const shownPage = () => shown!;
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Shows the page of the address that the tab was opened with. */
export async function openFirstPage(): Promise<void> {
  history.scrollRestoration = "manual";
  position = positionInHistory();
  history.replaceState({ position }, "");
  addEventListener("popstate", () => void goBackOrForward());
  await show(pageAt(location.pathname));
}

/** `start` begins this example on the page that opens. */
export async function navigate(path: string, start?: ExampleId): Promise<void> {
  // Loaded first: when that fails, the address must not have changed.
  await load(pageAt(path));
  position += 1;
  history.pushState({ position }, "", path);
  await show(pageAt(path), "forward", start);
}

async function goBackOrForward(): Promise<void> {
  const direction = directionTo(position, positionInHistory());
  position = positionInHistory();
  await show(pageAt(location.pathname), direction);
}

function positionInHistory(): number {
  return (history.state as { position?: number } | null)?.position ?? 0;
}

async function show(page: Page, direction?: Direction, start?: ExampleId): Promise<void> {
  const { default: Screen, enter } = await load(page);
  const change = () => {
    enter?.(start);
    shown = { page, Screen };
    document.title = TITLES[page];
    flushSync(() => listeners.forEach((listener) => listener()));
    scrollTo(0, 0);
  };
  if (!direction || !("startViewTransition" in document) || isCalm()) return change();
  document.documentElement.dataset.direction = direction;
  await document.startViewTransition(change).updateCallbackDone;
}
