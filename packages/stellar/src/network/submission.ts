import { rpc, scValToNative } from "@stellar/stellar-sdk";
import { formatAmount } from "@arrivalpay/core";
import { NETWORK_BUSY } from "../errors/contract-error.ts";
import type { PreparedInvocation } from "./invocations.ts";
import { sorobanServer } from "./rpc.ts";
import { sleep } from "./sleep.ts";
import {
  transactionHash,
  type TransactionResult,
  transactionStatus,
  verifySignedTransaction,
} from "./transactions.ts";

/** How long a transaction can still enter a ledger after it was prepared. */
export const VALID_FOR_SECONDS = 180;
const MAX_SENDS = 5;
const SEND_AGAIN_MS = 3_000;
const LOOK_AGAIN_MS = 2_000;
/** Enough to see a ledger after the transaction has expired. */
const LOOK_FOR_MS = 210_000;

export type InvocationResult = TransactionResult & {
  /** The fee that was charged, in XLM. */
  fee?: string;
  /** What the contract returned. */
  value?: unknown;
};

let hasSent = false;

/** Whether this program has sent anything yet, from any account. An error must not deny it. */
export function hasSentAnything(): boolean {
  return hasSent;
}

/**
 * Sends a signed transaction and waits for its result. The same envelope can be sent more than
 * once because its sequence number lets it run only once. After any doubt the chain is asked
 * first, and an unknown result stays `pending`.
 */
export async function submitInvocation(
  invocation: Pick<PreparedInvocation, "xdr" | "sourceAddress" | "expiresAt">,
  signedXdr: string,
): Promise<InvocationResult> {
  const signed = verifySignedTransaction(invocation.xdr, signedXdr, invocation.sourceAddress);
  const hash = transactionHash(signed);
  hasSent = true;
  for (let attempt = 1; attempt <= MAX_SENDS; attempt++) {
    const status = await sorobanServer.sendTransaction(signed).then(
      (sent) => sent.status,
      () => "UNKNOWN" as const,
    );
    // Only a first rejection is final. A later one may mean that an earlier try did run.
    if (status === "ERROR" && attempt === 1)
      return {
        hash,
        state: "failed",
        message:
          "Stellar rejected this transaction before it was included. Refresh your account and try again.",
      };
    if (status !== "TRY_AGAIN_LATER") return waitForResult(hash, invocation.expiresAt);
    const seen = await invocationStatus(hash, invocation.expiresAt);
    if (seen.state !== "pending") return seen;
    await sleep(SEND_AGAIN_MS);
  }
  return {
    hash,
    state: "pending",
    message: `${NETWORK_BUSY} Check this transaction before starting another.`,
  };
}

/** Asks for a transaction by its hash. `failed` means that it can no longer change anything. */
export async function invocationStatus(hash: string, expiresAt: number): Promise<InvocationResult> {
  const found = await sorobanServer.getTransaction(hash);
  if (found.status !== rpc.Api.GetTransactionStatus.NOT_FOUND) {
    const fee = formatAmount(found.resultXdr.feeCharged);
    if (found.status === rpc.Api.GetTransactionStatus.FAILED)
      return {
        hash,
        state: "failed",
        fee,
        message:
          "The transaction failed, so nothing changed except the network fee. Refresh before trying again.",
      };
    const value: unknown = found.returnValue && scValToNative(found.returnValue);
    return { hash, state: "confirmed", fee, value };
  }
  // The server sends these times as text, whatever the types say.
  const newest = Number(found.latestLedgerCloseTime);
  const oldest = Number(found.oldestLedgerCloseTime);
  // The server forgets old transactions. Horizon still has them.
  if (oldest > expiresAt - VALID_FOR_SECONDS) return transactionStatus(hash, expiresAt);
  if (newest > expiresAt)
    return {
      hash,
      state: "failed",
      message: "The transaction expired without reaching the network. Nothing changed.",
    };
  return unconfirmed(hash);
}

/**
 * A server that gives no answer says nothing about the transaction, so the search goes on until the
 * transaction can no longer run. The clock of the device only ends the search, it decides no result.
 */
async function waitForResult(hash: string, expiresAt: number): Promise<InvocationResult> {
  const end = Date.now() + LOOK_FOR_MS;
  while (Date.now() < end) {
    const seen = await invocationStatus(hash, expiresAt).catch(() => undefined);
    if (seen && seen.state !== "pending") return seen;
    await sleep(LOOK_AGAIN_MS);
  }
  return unconfirmed(hash);
}

function unconfirmed(hash: string): InvocationResult {
  return {
    hash,
    state: "pending",
    message: "The result is not confirmed yet. Check this transaction before trying again.",
  };
}
