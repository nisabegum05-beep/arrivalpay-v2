import type { ActionState } from "./action.ts";
import type { Example } from "./examples.ts";
import type { Facts } from "./facts.ts";
import type { FamilyAction } from "../family/family-state.ts";
import { PAYMENT_IDS, type PaymentId } from "./payments.ts";
import type { Checker } from "./people.ts";
import type { LogEntry } from "./storage.ts";

export type SetupStepId = "accounts" | "token" | "contract" | "wallet" | "deposit" | "limit";
/** Everything that somebody does in a demo. Each of these is a transaction. */
export type ActionId =
  | SetupStepId
  | "sign"
  | Checker
  | FamilyAction
  | "release"
  | "repay"
  | "add"
  | "announce"
  | PaymentId;
export type Setup = { phase: "running" | "ready" } | { phase: "failed"; message: string };

/** Everything that the screens show. It is replaced as a whole with every change. */
export type DemoState = {
  example: Example;
  /** The address of the visitor's wallet, when it signs for the family. */
  wallet?: string;
  setup: Setup;
  /** What the chain said the last time. Undefined until it was asked once. */
  facts?: Facts;
  /** The latest try of every action, by its name. */
  actions: Partial<Record<ActionId, ActionState>>;
  log: LogEntry[];
  /** A transaction from before a reload whose result is still looked up. */
  earlier?: string;
};

/** The payments of this demo that were made. */
export const paidLinks = (state: Pick<DemoState, "log">): PaymentId[] =>
  PAYMENT_IDS.filter((id) => hasHappened(state, id));

export function hasHappened({ log }: Pick<DemoState, "log">, id: ActionId): boolean {
  return log.some((entry) => entry.id === id);
}

/** What the school paid the agency in all. Undefined when this tab did not see the payment. */
export function repaidOf({ log }: Pick<DemoState, "log">): bigint | undefined {
  const paid = log.find((entry) => entry.id === "repay")?.paid;
  return paid === undefined ? undefined : BigInt(paid);
}

/** The confirmed transaction of an action. The tab still knows it after a reload. */
export function proofOf({ log }: Pick<DemoState, "log">, id: ActionId): string | undefined {
  return log.find((entry) => entry.id === id)?.hash;
}
