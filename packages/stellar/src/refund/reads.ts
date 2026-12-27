import {
  bytesToHex,
  type IssuedAsset,
  type ListRow,
  merkleProof,
  type VisaList,
} from "@arrivalpay/core";
import { Asset } from "@stellar/stellar-sdk";
import { SorobanError } from "../errors/contract-error.ts";
import { simulateRead } from "../network/invocations.ts";
import { network } from "../network/testnet.ts";
import { address, bytes32, list as listOf, text, visaResult } from "./encoding.ts";

export type PromiseStatus = "Signed" | "OwedToFamily" | "OwedToAgent" | "Closed";
/** A promise is stored under the school and the code in the family's file. */
export type PromiseKey = { school: string; code: string };
export type RefundPromise = {
  source: string;
  family: string;
  amount: bigint;
  signedAt: number;
  termEnd: number;
  /** When the agent's money went to the family, or 0 before that. */
  agentPaidAt: number;
  status: PromiseStatus;
};
/** Fixed at deployment. Durations are in seconds, the fee in hundredths of a percent. */
export type ContractTimes = {
  claimWindow: number;
  lateFeeBps: number;
  lateGrace: number;
  maxListPeriod: number;
  termMax: number;
  termMin: number;
  withdrawNotice: number;
  withdrawWindow: number;
};
export type ContractSetup = {
  token: string;
  agent: string;
  checkers: string[];
  times: ContractTimes;
};
type Fields = Record<string, bigint | number>;

/** Returns null when the school has no promise with this code. */
export async function readPromise(
  contractId: string,
  { school, code }: PromiseKey,
): Promise<RefundPromise | null> {
  const found = await orNull(
    simulateRead(contractId, "get_promise", [address(school), bytes32(code)]),
  );
  if (!found) return null;
  const { source, family, amount, status, ...times } = found as Fields & {
    source: Uint8Array;
    family: string;
    amount: bigint;
    status: [PromiseStatus];
  };
  return {
    source: bytesToHex(source),
    family,
    amount,
    signedAt: Number(times.signed_at),
    termEnd: Number(times.term_end),
    agentPaidAt: Number(times.agent_paid_at),
    status: status[0],
  };
}

/** Returns how many of the three checkers have confirmed the list. It counts from two. */
export async function readConfirmations(contractId: string, listId: string): Promise<number> {
  const found = await orNull(simulateRead(contractId, "get_list", [bytes32(listId)]));
  const { confirmations } = (found ?? { confirmations: 0 }) as { confirmations: number };
  return [...confirmations.toString(2)].filter((bit) => bit === "1").length;
}

/** A school that the agent never gave a limit has zero for both values. */
export async function readSchool(
  contractId: string,
  school: string,
): Promise<{ limit: bigint; openTotal: bigint }> {
  const found = await simulateRead(contractId, "get_school", [address(school)]);
  const { limit, open_total: openTotal } = found as { limit: bigint; open_total: bigint };
  return { limit, openTotal };
}

export async function readReserve(contractId: string): Promise<bigint> {
  return (await simulateRead(contractId, "get_reserve")) as bigint;
}

export async function readSetup(contractId: string): Promise<ContractSetup> {
  const { config, ...addresses } = (await simulateRead(contractId, "get_config")) as Pick<
    ContractSetup,
    "token" | "agent" | "checkers"
  > & { config: Fields };
  return { ...addresses, times: readTimes(config) };
}

export function readTimes(config: Fields): ContractTimes {
  return {
    claimWindow: Number(config.claim_window),
    lateFeeBps: Number(config.late_fee_bps),
    lateGrace: Number(config.late_grace),
    maxListPeriod: Number(config.max_list_period),
    termMax: Number(config.term_max),
    termMin: Number(config.term_min),
    withdrawNotice: Number(config.withdraw_notice),
    withdrawWindow: Number(config.withdraw_window),
  };
}

/** Whether a confirmed list holds this row. Never sent, because that would publish the number. */
export async function checkRow(contractId: string, list: VisaList, row: ListRow): Promise<boolean> {
  const proof = merkleProof(list.data.source, list.rows, row.number);
  const args = [
    bytes32(list.id),
    text(row.number),
    visaResult(row.result),
    listOf(proof.map(bytes32)),
  ];
  return (await simulateRead(contractId, "check_row", args)) as boolean;
}

/** Any contract can call itself TESTUSD. Only the real one has the address that Stellar gives it. */
export async function readTokenAsset(token: string): Promise<IssuedAsset> {
  const name = await simulateRead(token, "name");
  const [code, issuer] = String(name).split(":");
  if (code && issuer && new Asset(code, issuer).contractId(network.passphrase) === token)
    return { code, issuer };
  throw new SorobanError("INVALID_RESPONSE", "The token is not the contract of a Stellar asset.");
}

/** How much of a token an account or a contract holds. */
export async function readBalance(token: string, holder: string): Promise<bigint> {
  return (await simulateRead(token, "balance", [address(holder)])) as bigint;
}

async function orNull(read: Promise<unknown>): Promise<unknown> {
  try {
    return await read;
  } catch (error) {
    if (error instanceof SorobanError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}
