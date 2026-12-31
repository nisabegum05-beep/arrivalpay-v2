import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { whenVisible } from "./when-visible.ts";

/** A page that can be hidden, as when the visitor opens another tab. */
function page(visibilityState: DocumentVisibilityState) {
  const events = new EventTarget();
  return Object.assign(events, {
    visibilityState,
    turn(state: DocumentVisibilityState) {
      this.visibilityState = state;
      events.dispatchEvent(new Event("visibilitychange"));
    },
  });
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("waits until the page was seen for the whole time, and runs once", () => {
  const [shown, run] = [page("visible"), vi.fn()];
  whenVisible(3_000, run, shown);
  vi.advanceTimersByTime(2_999);
  expect(run).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(run).toHaveBeenCalledOnce();
  shown.turn("hidden");
  shown.turn("visible");
  vi.advanceTimersByTime(60_000);
  expect(run).toHaveBeenCalledOnce();
});

it("never runs in a hidden tab, and counts from the start when the visitor comes", () => {
  const [hidden, run] = [page("hidden"), vi.fn()];
  whenVisible(3_000, run, hidden);
  vi.advanceTimersByTime(60_000);
  hidden.turn("visible");
  vi.advanceTimersByTime(2_000);
  hidden.turn("hidden");
  vi.advanceTimersByTime(60_000);
  expect(run).not.toHaveBeenCalled();
  hidden.turn("visible");
  vi.advanceTimersByTime(3_000);
  expect(run).toHaveBeenCalledOnce();
});

it("does not run any more when the visitor has left the page", () => {
  const [shown, run] = [page("visible"), vi.fn()];
  const stop = whenVisible(3_000, run, shown);
  stop();
  shown.turn("visible");
  vi.advanceTimersByTime(60_000);
  expect(run).not.toHaveBeenCalled();
});
