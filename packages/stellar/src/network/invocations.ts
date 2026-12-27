import {
  BASE_FEE,
  Contract,
  rpc,
  scValToNative,
  type Transaction,
  TransactionBuilder,
  type xdr,
} from "@stellar/stellar-sdk";
import { formatAmount } from "@arrivalpay/core";
import { safeSimulationError, SorobanError } from "../errors/contract-error.ts";
import { sorobanServer } from "./rpc.ts";
import { network } from "./testnet.ts";
import {
  transactionHash,
  type TransactionResult,
  verifySignedTransaction,
} from "./transactions.ts";

/** 1 XLM. A fee above this points to a wrong estimate, so nothing is offered for signing. */
const MAX_FEE_STROOPS = 10_000_000n;

export type PreparedInvocation = {
  method: string;
  xdr: string;
  sourceAddress: string;
  hash?: string;
  expiresAt?: number;
  fee?: string;
};

async function loadAccount(address: string) {
  try {
    return await sorobanServer.getAccount(address);
  } catch {
    throw new SorobanError(
      "ACCOUNT_MISSING",
      "This account needs to exist and hold XLM on Testnet before it can use the contract.",
    );
  }
}

/** Simulates a call and returns it ready to sign. Throws before any signature if it would fail. */
export async function prepareWrite(
  contractId: string,
  method: string,
  args: xdr.ScVal[],
  sourceAddress: string,
): Promise<PreparedInvocation> {
  const account = await loadAccount(sourceAddress);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: network.passphrase,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(180)
    .build();
  let prepared: Transaction;
  try {
    prepared = await sorobanServer.prepareTransaction(tx);
  } catch (error) {
    throw safeSimulationError(String((error as Error)?.message ?? error));
  }
  if (BigInt(prepared.fee) > MAX_FEE_STROOPS)
    throw new SorobanError(
      "SIMULATION_FAILED",
      "The estimated network fee exceeds the 1 XLM limit.",
    );
  return {
    method,
    xdr: prepared.toXDR(),
    sourceAddress,
    hash: transactionHash(prepared),
    expiresAt: Number(prepared.timeBounds?.maxTime),
    fee: formatAmount(BigInt(prepared.fee)),
  };
}

/** Read-only. The viewer must be a funded account only because simulation needs a source account. */
export async function simulateRead(
  contractId: string,
  method: string,
  args: xdr.ScVal[],
  viewerAddress: string,
): Promise<unknown> {
  const account = await loadAccount(viewerAddress);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: network.passphrase,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build();
  const sim = await sorobanServer.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw safeSimulationError(sim.error);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result)
    throw new SorobanError("INVALID_RESPONSE", "The contract returned no result.");
  return scValToNative(sim.result.retval);
}

/** Verifies the wallet did not modify the invocation, submits it, and polls
 * for a definitive result. A dropped connection or timeout is reported as
 * "pending", never silently retried or reported as failure — the same
 * discipline as transactions.ts. */
export async function submitInvocation(
  invocation: PreparedInvocation,
  signedXdr: string,
): Promise<TransactionResult> {
  const signed = verifySignedTransaction(invocation.xdr, signedXdr, invocation.sourceAddress);
  const hash = transactionHash(signed);
  try {
    const sent = await sorobanServer.sendTransaction(signed);
    // A rejection here is a classic submission failure (stale sequence,
    // insufficient fee/balance) — the contract call itself already passed
    // simulation in prepareWrite, so this is not a contract-level error.
    if (sent.status === "ERROR")
      throw new SorobanError(
        "TRANSACTION_FAILED",
        "Stellar rejected this transaction before it was included. Refresh your account and try again.",
      );
  } catch (error) {
    if (error instanceof SorobanError) return { hash, state: "failed", message: error.message };
    return {
      hash,
      state: "pending",
      message: "Submission was interrupted. Check this hash before preparing another transaction.",
    };
  }
  return pollResult(hash);
}

export async function pollResult(hash: string): Promise<TransactionResult> {
  let response;
  try {
    response = await sorobanServer.pollTransaction(hash, {
      attempts: 20,
      sleepStrategy: rpc.LinearSleepStrategy,
    });
  } catch {
    return {
      hash,
      state: "pending",
      message: "The result is not confirmed yet. Check this transaction before trying again.",
    };
  }
  if (response.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash, state: "confirmed" };
  if (response.status === rpc.Api.GetTransactionStatus.FAILED)
    return {
      hash,
      state: "failed",
      message: "Stellar rejected this transaction. Refresh before retrying.",
    };
  return {
    hash,
    state: "pending",
    message: "The result is not confirmed yet. Check this transaction before trying again.",
  };
}
