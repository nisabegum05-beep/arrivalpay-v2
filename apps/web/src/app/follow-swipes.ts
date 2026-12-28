import type { RefObject } from "react";
import { navigate, shownPage } from "./navigation.ts";
import { pageBeside } from "./route.ts";
import {
  changesPage,
  directionOf,
  followed,
  isFarEnough,
  speedAt,
  type Step,
  wayOf,
} from "./swipe.ts";
import { addWheel, NO_PUSH, QUIET_MS } from "./touchpad.ts";

/** A phone goes back or forward itself when a finger comes in from the edge. */
const EDGE_PX = 24;

type Place = RefObject<HTMLElement | null>;
/** Below zero is to the left. */
type Hand = {
  pull: (distance: number) => void;
  /** Changes the page, or lets it go back to its place. */
  letGo: (distance: number, speed?: number) => void;
};

/** Lets a finger or a touchpad move the page aside. Returns what ends it. */
export function followSwipes(main: Place, doors: Place): () => void {
  const end = new AbortController();
  const hand = newHand(main, doors);
  followFinger(hand, end.signal);
  followTouchpad(hand, end.signal);
  return () => end.abort();
}

function newHand(main: Place, doors: Place): Hand {
  const nextPage = (distance: number) => pageBeside(shownPage().page, directionOf(distance));
  /** Without a number the page stands at its place again. */
  const put = (pull?: number, isEnough = false) => {
    for (const element of [main.current!, doors.current!]) {
      element.toggleAttribute("data-held", pull !== undefined);
      element.toggleAttribute("data-enough", isEnough);
    }
    main.current!.style.translate = pull === undefined ? "" : `${pull}px`;
    doors.current!.style.setProperty("--pull", `${pull ?? 0}px`);
  };
  return {
    pull: (distance) => {
      const hasNext = nextPage(distance) !== undefined;
      put(followed(distance, hasNext), hasNext && isFarEnough(distance, innerWidth));
    },
    letGo: (distance, speed = 0) => {
      const to = nextPage(distance);
      // The next page comes in a new `main`, which stands at its place.
      if (to && changesPage({ distance, speed, width: innerWidth })) void navigate(`/${to}`);
      else put();
    },
  };
}

function followFinger({ pull, letGo }: Hand, signal: AbortSignal): void {
  let start: PointerEvent | undefined;
  let steps: Step[] = [];
  const isOther = (event: PointerEvent) => event.pointerId !== start?.pointerId;
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" || !event.isPrimary || isElsewhere(event)) return;
    if (event.clientX < EDGE_PX || event.clientX > innerWidth - EDGE_PX) return;
    start = event;
    steps = [];
  };
  const onMove = (event: PointerEvent) => {
    if (!start || isOther(event)) return;
    const distance = event.clientX - start.clientX;
    const way = steps.length > 0 ? "sideways" : wayOf(distance, event.clientY - start.clientY);
    if (way === "upright") start = undefined;
    if (way !== "sideways") return;
    steps.push({ x: event.clientX, time: event.timeStamp });
    pull(distance);
  };
  const onEnd = (event: PointerEvent) => {
    if (!start || isOther(event)) return;
    // Cancelled means that the browser scrolls instead. Then the page goes back to its place.
    const distance = event.type === "pointercancel" ? 0 : event.clientX - start.clientX;
    if (steps.length > 0) letGo(distance, speedAt(steps, event.timeStamp));
    start = undefined;
  };
  addEventListener("pointerdown", onDown, { signal });
  addEventListener("pointermove", onMove, { signal });
  addEventListener("pointerup", onEnd, { signal });
  addEventListener("pointercancel", onEnd, { signal });
  keepSidewaysForUs(signal);
}

/** The browser goes on scrolling up and down. On a page that is zoomed in, it scrolls every way. */
function keepSidewaysForUs(signal: AbortSignal): void {
  const { style } = document.documentElement;
  const choose = () => (style.touchAction = isZoomedIn() ? "" : "pan-y pinch-zoom");
  choose();
  visualViewport?.addEventListener("resize", choose, { signal });
  signal.addEventListener("abort", () => (style.touchAction = ""));
}

function followTouchpad({ pull, letGo }: Hand, signal: AbortSignal): void {
  let push = NO_PUSH;
  let rest: ReturnType<typeof setTimeout> | undefined;
  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey || isElsewhere(event)) return;
    push = addWheel(push, event, innerWidth);
    const isPulling = push.way === "sideways" && push.changedAt === undefined;
    const isChange = push.changedAt === event.timeStamp;
    // Otherwise the browser itself goes back to the last page.
    if (isPulling || Math.abs(event.deltaX) > Math.abs(event.deltaY)) event.preventDefault();
    if (!isPulling && !isChange) return;
    clearTimeout(rest);
    if (isChange) return letGo(push.x);
    pull(push.x);
    // A touchpad does not say when the fingers have left.
    rest = setTimeout(() => letGo(push.x), QUIET_MS);
  };
  addEventListener("wheel", onWheel, { signal, passive: false });
  signal.addEventListener("abort", () => clearTimeout(rest));
}

/** The names in the bar can be wider than a phone and scroll. A page that is zoomed in moves, too. */
function isElsewhere({ target }: Event): boolean {
  return isZoomedIn() || (target instanceof Element && target.closest(".bar") !== null);
}

const isZoomedIn = () => (visualViewport?.scale ?? 1) > 1;
