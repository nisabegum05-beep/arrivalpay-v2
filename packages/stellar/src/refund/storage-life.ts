import { hexToBytes32 } from "@arrivalpay/core";
import { Address, xdr } from "@stellar/stellar-sdk";
import { safeContractError } from "../errors/contract-error.ts";
import { sorobanServer } from "../network/rpc.ts";
import { bytes32 } from "./encoding.ts";

/** The network closes a ledger about every 5 seconds, so a date from this is an estimate. */
const LEDGER_SECONDS = 5;

export function codeKey(wasmHash: string): xdr.LedgerKey {
  return xdr.LedgerKey.contractCode(
    new xdr.LedgerKeyContractCode({ hash: hexToBytes32(wasmHash) }),
  );
}

export function instanceKey(contractId: string): xdr.LedgerKey {
  return dataKey(contractId, xdr.ScVal.scvLedgerKeyContractInstance());
}

export function listKey(contractId: string, listId: string): xdr.LedgerKey {
  return dataKey(contractId, xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("List"), bytes32(listId)]));
}

/**
 * About when a record will be archived if nobody uses or renews it, in unix seconds. Null means
 * that it is archived or was never stored.
 */
export async function storedUntil(
  key: xdr.LedgerKey,
  now = Math.floor(Date.now() / 1000),
): Promise<number | null> {
  const { entries, latestLedger } = await sorobanServer.getLedgerEntries(key).catch(() => {
    throw safeContractError(undefined);
  });
  const last = entries[0]?.liveUntilLedgerSeq;
  if (last === undefined || last < latestLedger) return null;
  return now + (last - latestLedger) * LEDGER_SECONDS;
}

function dataKey(contractId: string, key: xdr.ScVal): xdr.LedgerKey {
  return xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: new Address(contractId).toScAddress(),
      key,
      durability: xdr.ContractDataDurability.persistent,
    }),
  );
}
