import { type CallResult, SorobanError, StellarError } from "@arrivalpay/stellar";

/** What the screen shows while a transaction is on its way. */
export type ActionState =
  | { phase: "idle" }
  | { phase: "preparing" }
  | { phase: "signing"; fee: string }
  | { phase: "sent"; hash: string }
  | { phase: "settled"; hash: string }
  | { phase: "failed"; message: string; hash?: string }
  /** It can still run, so nothing new is offered until its result is known. */
  | { phase: "unknown"; message: string; hash: string };

const UNEXPECTED =
  "This page met an unexpected problem. Reload it: it looks for your last transaction before anything else.";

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

export function afterResult({ state, hash, message = "" }: CallResult<unknown>): ActionState {
  if (state === "confirmed") return { phase: "settled", hash };
  return { phase: state === "pending" ? "unknown" : "failed", hash, message };
}

function afterError(error: unknown, openHash: string | undefined): ActionState {
  const message = sentenceOf(error);
  const isStillOpen = error instanceof SorobanError && error.code === "NOT_CONFIRMED";
  if (isStillOpen && openHash) return { phase: "unknown", hash: openHash, message };
  return { phase: "failed", message };
}

/** Our own errors are sentences for people. Any other text could repeat an application number. */
export function sentenceOf(error: unknown): string {
  const isOurs = error instanceof SorobanError || error instanceof StellarError;
  return isOurs ? error.message : UNEXPECTED;
}

export function isBusy({ phase }: ActionState): boolean {
  return phase === "preparing" || phase === "signing" || phase === "sent";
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
