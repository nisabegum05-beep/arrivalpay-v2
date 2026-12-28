import { type InvocationResult, invocationStatus } from "@arrivalpay/stellar";
import type { OpenTransaction } from "./storage.ts";

const LOOK_AGAIN_MS = 1_500;

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Asks until the result of an earlier transaction is known. It always ends: a transaction can enter
 * a ledger for three minutes only, and after that the network knows that it never will.
 */
export async function resultOf({ hash, expiresAt }: OpenTransaction): Promise<InvocationResult> {
  for (;;) {
    const result = await invocationStatus(hash, expiresAt).catch(() => undefined);
    if (result && result.state !== "pending") return result;
    await pause(LOOK_AGAIN_MS);
  }
}
