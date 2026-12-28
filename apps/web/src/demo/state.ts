import type { ActionState } from "./action.ts";
import type { Example } from "./examples.ts";
import type { Facts } from "./facts.ts";
import type { LogEntry } from "./storage.ts";

export type SetupStepId = "accounts" | "token" | "contract" | "deposit" | "limit";
export type Setup = { phase: "running" | "ready" } | { phase: "failed"; message: string };

/** Everything that the screens show. It is replaced as a whole with every change. */
export type DemoState = {
  example: Example;
  setup: Setup;
  /** What the chain said the last time. Undefined until it was asked once. */
  facts?: Facts;
  /** The latest try of every action, by its name. */
  actions: Record<string, ActionState>;
  log: LogEntry[];
  /** A transaction from before a reload whose result is still looked up. */
  earlier?: string;
};

export function hasHappened({ log }: Pick<DemoState, "log">, id: string): boolean {
  return log.some((entry) => entry.id === id);
}
