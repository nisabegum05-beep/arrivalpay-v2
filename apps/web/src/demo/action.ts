import { type CallResult, SorobanError, StellarError } from "@arrivalpay/stellar";
import { SetupError } from "@arrivalpay/test-world";

/** What the screen shows while a transaction is on its way. */
export type ActionState =
  | { phase: "idle" }
  | { phase: "preparing" }
  | { phase: "signing"; fee: string }
  | { phase: "sent"; hash: string }
  /** `value` is what the contract returned. */
  | { phase: "settled"; hash: string; value?: unknown }
  | { phase: "failed"; message: string; hash?: string }
  /** It can still run, so nothing new is offered until its result is known. */
  | { phase: "unknown"; message: string; hash: string };

const UNEXPECTED =
  "This page met an unexpected problem. Reload it: it looks for your last transaction before anything else.";

/** An error of this website. Its message is a sentence for people and holds nothing private. */
export class SentenceError extends Error {}

/** Runs a call of the refund client and tells the screen where it stands. */
export async function runAction(
  call: () => Promise<CallResult<unknown>>,
  show: (state: ActionState) => void,
  openHash: () => string | undefined,
): Promise<ActionState> {
  show({ phase: "preparing" });
  const state = await call().then(afterResult, (error: unknown) => afterError(error, openHash()));
  show(state);
  return state;
}

function afterResult({ state, hash, message = "", value }: CallResult<unknown>): ActionState {
  if (state === "confirmed") return { phase: "settled", hash, value };
  return { phase: state === "pending" ? "unknown" : "failed", hash, message };
}

function afterError(error: unknown, openHash: string | undefined): ActionState {
  const message = sentenceOf(error);
  const isStillOpen = error instanceof SorobanError && error.code === "NOT_CONFIRMED";
  if (isStillOpen && openHash) return { phase: "unknown", hash: openHash, message };
  return { phase: "failed", message };
}

/** Our own errors are sentences for people. Any other text could repeat an application number. */
const OURS = [SorobanError, StellarError, SetupError, SentenceError];
export function sentenceOf(error: unknown): string {
  return OURS.some((kind) => error instanceof kind) ? (error as Error).message : UNEXPECTED;
}

export function isBusy(state: ActionState | undefined): boolean {
  return state !== undefined && progressText(state) !== undefined;
}

/** The words on the pressed button until the result is there. */
export function progressText(state: ActionState): string | undefined {
  switch (state.phase) {
    case "preparing":
      return "Preparing…";
    case "signing":
      return "Waiting for the signature…";
    case "sent":
      return "Sent. Waiting for Stellar…";
    default:
      return undefined;
  }
}
