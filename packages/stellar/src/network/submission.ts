import { rpc, scValToNative, type Transaction } from "@stellar/stellar-sdk";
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
/** After the server said that its queue is full. */
const SEND_AGAIN_MS = 3_000;
/** After sending got no answer. Two ledgers have closed by then, so a transaction that arrived shows. */
const LOST_AFTER_MS = 10_000;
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
  hasSent = true;
  const answer = await send(signed);
  // Only a first rejection is final. A later one may mean that an earlier try did run.
  if (answer === "ERROR")
    return {
      hash: transactionHash(signed),
      state: "failed",
      message:
        "Stellar rejected this transaction before it was included. Refresh your account and try again.",
    };
  return waitForResult(signed, invocation.expiresAt, answer);
}

/** `UNKNOWN` means that no answer came, so the transaction may have arrived or not. */
function send(signed: Transaction): Promise<string> {
  return sorobanServer.sendTransaction(signed).then(
    ({ status }) => status,
    () => "UNKNOWN",
  );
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
 * Looks for the transaction until it can no longer run. The same envelope is sent again only when the
 * chain has just answered that it is not there. The clock of the device may stop that, and it ends the
 * search, but it decides no result.
 */
async function waitForResult(
  signed: Transaction,
  expiresAt: number,
  answer: string,
): Promise<InvocationResult> {
  const hash = transactionHash(signed);
  const end = Date.now() + LOOK_FOR_MS;
  let last = { answer, at: Date.now() };
  let sends = 1;
  while (Date.now() < end) {
    // A server that gives no answer says nothing about the transaction.
    const seen = await invocationStatus(hash, expiresAt).catch(() => undefined);
    if (seen && seen.state !== "pending") return seen;
    const isRefused = last.answer === "TRY_AGAIN_LATER";
    const isLost = last.answer === "UNKNOWN" && Date.now() - last.at >= LOST_AFTER_MS;
    await sleep(isRefused ? SEND_AGAIN_MS : LOOK_AGAIN_MS);
    const canRun = Date.now() / 1000 < expiresAt;
    if (seen && (isRefused || isLost) && canRun && sends < MAX_SENDS) {
      last = { answer: await send(signed), at: Date.now() };
      sends++;
    }
  }
  return last.answer === "TRY_AGAIN_LATER" ? busy(hash) : unconfirmed(hash);
}

function busy(hash: string): InvocationResult {
  return {
    hash,
    state: "pending",
    message: `${NETWORK_BUSY} Check this transaction before starting another.`,
  };
}

function unconfirmed(hash: string): InvocationResult {
  return {
    hash,
    state: "pending",
    message: "The result is not confirmed yet. Check this transaction before trying again.",
  };
}
