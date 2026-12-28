import type { InvocationResult } from "@arrivalpay/stellar";

/** The test world could not be set up. The message is a sentence that can be shown as it is. */
export class SetupError extends Error {}

/** Throws unless the transaction is known to have succeeded. */
export function confirmed(text: string, { state, message, hash }: InvocationResult): void {
  if (state === "confirmed") return;
  const reason = message ?? "The result is not known.";
  throw new SetupError(`${text}: ${reason} Transaction ${hash}`);
}
