import type { RolePage } from "../app/route.ts";
import type { Start } from "../examples/cards.ts";
import { type FamilyState, familyState } from "../family/family-state.ts";
import { shown } from "../ui/amount.ts";
import type { ActionState } from "./action.ts";
import type { Demo } from "./demo.ts";
import { pause } from "./earlier.ts";
import { familyFacts } from "./facts.ts";
import { type ActionId, type DemoState, hasHappened } from "./state.ts";
import { PROMISED } from "./terms.ts";

/** So long a sentence stays at least. The time until Stellar answers is part of it. */
export const READING_MS = 2_000;

export type PlayedDemo = Pick<Demo, "state" | "sign" | "confirm" | "settle">;
/** What the card says. Undefined when the visitor does the steps. */
export type PlayView = { phase: "on" | "over"; text: string };
type Step = {
  id: ActionId;
  page: RolePage;
  text: string;
  take: (demo: PlayedDemo) => Promise<ActionState>;
};

const STEPS: Partial<Record<FamilyState, Step>> = {
  unsigned: {
    id: "sign",
    page: "school",
    text: `The school signs: it owes the family ${shown(PROMISED)} if the visa is refused.`,
    take: (demo) => demo.sign(),
  },
  signed: {
    id: "checker 1",
    page: "checkers",
    text: "The first checker confirms the list.",
    take: (demo) => demo.confirm("checker 1"),
  },
  "one-check": {
    id: "checker 2",
    page: "checkers",
    text: "A second checker confirms the same list.",
    take: (demo) => demo.confirm("checker 2"),
  },
  "refund-ready": {
    id: "claim",
    page: "family",
    text: "The visa was refused. The agency's ready money pays the family its refund.",
    take: (demo) => demo.settle("claim"),
  },
};

/** Only the refused visa, and only with test accounts: nobody else may sign with a visitor's wallet. */
export const canPlay = ({ example, wallet, isPlayed }: Start) =>
  isPlayed === true && example === "refused" && wallet === undefined;

/**
 * Presses the buttons of the demo for a visitor who wants to watch. What comes next is read from the
 * chain, so it goes on from wherever the demo is.
 */
export class Play {
  view: PlayView | undefined;
  readonly #demo: PlayedDemo;
  readonly #open: (page: RolePage) => Promise<boolean>;
  readonly #tell: () => void;
  #isStopped = false;

  /** `open` shows the page of a person. It says no when the visitor has gone somewhere else. */
  constructor(demo: PlayedDemo, open: (page: RolePage) => Promise<boolean>, tell: () => void) {
    this.#demo = demo;
    this.#open = open;
    this.#tell = tell;
  }

  /** The visitor goes on alone. A step that was sent before cannot be taken back. */
  stop(): void {
    this.#isStopped = true;
    this.#show(undefined);
  }

  async run(): Promise<void> {
    for (let step = this.#next(); step; step = this.#next()) {
      const { page, text, take } = step;
      if (!(await this.#open(page))) return this.stop();
      if (this.#isStopped) return;
      this.#show({ phase: "on", text });
      const [result] = await Promise.all([take(this.#demo), pause(READING_MS)]);
      if (this.#isStopped) return;
      if (result.phase !== "settled") return this.stop();
    }
    if (this.#isStopped) return;
    if (stateOf(this.#demo.state) !== "paid") return this.stop();
    this.#show({ phase: "over", text: "The family has its refund." });
  }

  /** A confirmed step is never taken again, also when the chain was read a moment too early. */
  #next(): Step | undefined {
    const { state } = this.#demo;
    const family = stateOf(state);
    const step = this.#isStopped || !family ? undefined : STEPS[family];
    return step && !hasHappened(state, step.id) ? step : undefined;
  }

  #show(view: PlayView | undefined): void {
    this.view = view;
    this.#tell();
  }
}

function stateOf({ setup, facts, example }: DemoState): FamilyState | undefined {
  if (setup.phase !== "ready" || !facts) return undefined;
  return familyState(familyFacts(facts, example));
}
