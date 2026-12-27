import { rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { SorobanError } from "../errors/contract-error.ts";
import { sorobanServer } from "../network/rpc.ts";
import { readTimes } from "./reads.ts";

export type PendingWithdrawal = {
  amount: bigint;
  /** Unix seconds, like the two times below. */
  announcedAt: number;
  earliest: number;
  /** The last second in which the agent can still use this announcement. */
  latest: number;
  state: "waiting" | "open" | "over";
};

/**
 * Tells a family whether the agent is about to take money out of the reserve. The contract has no
 * call for this, so its stored record is read. Old events disappear from the server, so a missing
 * event would prove nothing.
 */
export async function readPendingWithdrawal(
  contractId: string,
  now = Math.floor(Date.now() / 1000),
): Promise<PendingWithdrawal | null> {
  const stored = await readInstance(contractId);
  const withdrawal = stored.get("Withdrawal") as
    { amount: bigint; announced_at: bigint } | undefined;
  if (!withdrawal) return null;
  const { withdrawNotice, withdrawWindow } = readTimes(
    stored.get("Config") as Record<string, bigint>,
  );
  const announcedAt = Number(withdrawal.announced_at);
  const earliest = announcedAt + withdrawNotice;
  const latest = earliest + withdrawWindow;
  const state = now < earliest ? "waiting" : now <= latest ? "open" : "over";
  return { amount: withdrawal.amount, announcedAt, earliest, latest, state };
}

/** Everything the contract keeps in its instance record, by the name of its key. */
async function readInstance(contractId: string): Promise<Map<string, unknown>> {
  const key = xdr.ScVal.scvLedgerKeyContractInstance();
  const found = await sorobanServer
    .getContractData(contractId, key, rpc.Durability.Persistent)
    .catch(() => undefined);
  const stored = found?.val.type === "contractData" ? found.val.value.val : undefined;
  // An unreadable record must never look like "no withdrawal is announced".
  if (stored?.type !== "scvContractInstance")
    throw new SorobanError(
      "INVALID_RESPONSE",
      "The contract record could not be read, so it is not known whether a withdrawal is announced. Try again.",
    );
  return new Map(
    (stored.value.storage ?? []).map((entry) => [
      String((scValToNative(entry.key) as unknown[])[0]),
      scValToNative(entry.val) as unknown,
    ]),
  );
}
