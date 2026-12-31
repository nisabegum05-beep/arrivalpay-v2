import type { Start } from "../examples/cards.ts";
import { Demo } from "./demo.ts";
import { EXAMPLES } from "./examples.ts";
import { type SavedDemo, saveDemo } from "./storage.ts";

/** Until the visitor presses the button nobody looks after it, so it is not used for longer. */
const MAX_AGE_MS = 30 * 60_000;
const MARK = "arrivalpay:ahead";

/** A demo, and the moment when its first step can be done. */
export type Made = { demo: Demo; ready: Promise<void> };
type Waiting = Made & { startedAt: number; keep: () => void };

/**
 * Makes the refused example ready while the visitor still reads. That is only the setup: the school,
 * the checkers and the family do nothing before the visitor starts the demo.
 */
export class Ahead {
  readonly #tell: () => void;
  #waiting: Waiting | undefined;

  constructor(tell: () => void) {
    this.#tell = tell;
  }

  /** Only once in every tab, also after a reload. */
  begin(): void {
    if (sessionStorage.getItem(MARK)) return;
    sessionStorage.setItem(MARK, "yes");
    let latest: SavedDemo | undefined;
    let isKept = false;
    // The tab does not remember a demo that the visitor has not started.
    const save = (saved: SavedDemo) => {
      latest = saved;
      if (isKept) saveDemo(saved);
    };
    const keep = () => {
      isKept = true;
      if (latest) saveDemo(latest);
    };
    const demo = new Demo(EXAMPLES.refused, this.#tell, { save });
    this.#waiting = { demo, ready: demo.setUp(), startedAt: Date.now(), keep };
  }

  /** What was made, when it fits. It is given away once, and otherwise it ends here. */
  take({ example, wallet }: Start): Made | undefined {
    const waiting = this.#waiting;
    this.#waiting = undefined;
    if (!waiting) return undefined;
    const { demo, ready, startedAt, keep } = waiting;
    const { phase } = demo.state.setup;
    const isFresh = Date.now() - startedAt <= MAX_AGE_MS;
    if (example !== "refused" || wallet || phase === "failed" || !isFresh) {
      demo.stop();
      return undefined;
    }
    keep();
    // The setup of a demo that is ready sends nothing. It reads the chain and its clock again.
    return { demo, ready: phase === "ready" ? demo.setUp() : ready };
  }
}
