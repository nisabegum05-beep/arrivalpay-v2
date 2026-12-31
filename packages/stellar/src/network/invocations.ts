import {
  Account,
  Contract,
  Keypair,
  rpc,
  scValToNative,
  type Transaction,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { displayAmount, formatAmount } from "@arrivalpay/core";
import {
  NETWORK_BUSY,
  safeContractError,
  safeSimulationError,
  SorobanError,
} from "../errors/contract-error.ts";
import { sorobanServer } from "./rpc.ts";
import { sleep } from "./sleep.ts";
import { VALID_FOR_SECONDS } from "./submission.ts";
import { network } from "./testnet.ts";
import { transactionHash } from "./transactions.ts";

/** 1 XLM. A fee above this points to a wrong estimate, so nothing is offered for signing. */
export const MAX_FEE_STROOPS = 10_000_000n;
/**
 * The most that is offered for a place in the ledger, on top of what the call itself uses. A full ledger
 * takes the highest offers, and the lowest one waited until it expired. Only what the ledger needed is
 * charged, so in a quiet ledger this costs the same as the lowest offer.
 */
const PLACE_IN_LEDGER_STROOPS = "10000";
/** A simulation needs a source account but does not look it up, so no real one is asked for. */
const NO_ACCOUNT = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const MAX_SIMULATIONS = 5;
const SIMULATE_AGAIN_MS = 2_000;

type SorobanOperation = xdr.Operation;

export type PreparedInvocation = {
  method: string;
  xdr: string;
  sourceAddress: string;
  hash: string;
  /** Unix seconds after which the transaction can no longer run. */
  expiresAt: number;
  /** The highest fee it can cost, in XLM. */
  fee: string;
  /** What the call would return now, such as the amount that `pay` takes. */
  expected: unknown;
};

async function loadAccount(address: string) {
  try {
    return await sorobanServer.getAccount(address);
  } catch {
    if (!(await isMissing(address))) throw safeContractError(undefined);
    throw new SorobanError(
      "ACCOUNT_MISSING",
      "This account needs to exist and hold XLM on Testnet before it can use the contract.",
    );
  }
}

/** The SDK words a lost connection as a missing account, so the ledger is asked once more. */
async function isMissing(address: string): Promise<boolean> {
  const accountId = Keypair.fromPublicKey(address).xdrAccountId();
  const key = xdr.LedgerKey.account(new xdr.LedgerKeyAccount({ accountId }));
  return sorobanServer.getLedgerEntries(key).then(
    ({ entries }) => entries.length === 0,
    () => false,
  );
}

/** Simulates an operation and returns it ready to sign. Throws before any signature if it would fail. */
export async function prepareInvocation(
  method: string,
  operation: SorobanOperation,
  sourceAddress: string,
  feeLimit = MAX_FEE_STROOPS,
): Promise<PreparedInvocation> {
  const unprepared = build(await loadAccount(sourceAddress), operation);
  const simulation = await simulate(unprepared);
  // The network runs a simulation without signatures and only lists who must sign. Without this
  // check, a call that belongs to somebody else would be sent, fail and still cost its fee.
  if (simulation.result?.auth.some(({ credentials }) => !isSender(credentials)))
    throw new SorobanError(
      "OTHER_SIGNATURE",
      "This action needs the signature of another account. Switch to the account it belongs to.",
    );
  const prepared = rpc.assembleTransaction(unprepared, simulation).build();
  if (BigInt(prepared.fee) > feeLimit) throw feeError(simulation, feeLimit);
  return {
    method,
    xdr: prepared.toXDR(),
    sourceAddress,
    hash: transactionHash(prepared),
    expiresAt: Number(prepared.timeBounds?.maxTime),
    fee: formatAmount(BigInt(prepared.fee)),
    expected: simulation.result && scValToNative(simulation.result.retval),
  };
}

/** Calls a contract without sending anything. */
export async function simulateRead(
  contractId: string,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<unknown> {
  const call = new Contract(contractId).call(method, ...args);
  const { result } = await simulate(build(new Account(NO_ACCOUNT, "0"), call));
  if (!result) throw new SorobanError("INVALID_RESPONSE", "The contract returned no result.");
  return scValToNative(result.retval);
}

function build(source: Account, operation: SorobanOperation): Transaction {
  return new TransactionBuilder(source, {
    fee: PLACE_IN_LEDGER_STROOPS,
    networkPassphrase: network.passphrase,
  })
    .addOperation(operation)
    .setTimeout(VALID_FOR_SECONDS)
    .build();
}

function isSender(credentials: xdr.SorobanCredentials): boolean {
  return credentials.type === "sorobanCredentialsSourceAccount";
}

/** Nothing is sent here, so a busy server is simply asked again. */
async function simulate(
  transaction: Transaction,
): Promise<rpc.Api.SimulateTransactionSuccessResponse> {
  let failure = new SorobanError("NETWORK_BUSY", `${NETWORK_BUSY} Try again in a minute.`);
  for (let attempt = 1; attempt <= MAX_SIMULATIONS; attempt++) {
    const answer = await sorobanServer.simulateTransaction(transaction).catch(() => undefined);
    if (answer && !rpc.Api.isSimulationError(answer)) return answer;
    if (!answer) failure = safeContractError(undefined);
    // The text of the server repeats the arguments of the call, so it is never passed on.
    else if (!/queue full/i.test(answer.error)) throw safeSimulationError(answer.error);
    await sleep(SIMULATE_AGAIN_MS);
  }
  throw failure;
}

function feeError(
  { transactionData }: rpc.Api.SimulateTransactionSuccessResponse,
  feeLimit: bigint,
): SorobanError {
  const { ext } = transactionData.build();
  if (ext.type === "resourceExt" && ext.value.archivedSorobanEntries.length > 0)
    return new SorobanError(
      "NEEDS_RENEWAL",
      "The contract needs to be renewed before this action. Your refund record is still there. Ask whoever runs the contract to renew it.",
    );
  const limit = displayAmount(formatAmount(feeLimit));
  return new SorobanError(
    "FEE_LIMIT",
    `The estimated network fee is above the limit of ${limit} XLM, so nothing was sent.`,
  );
}
