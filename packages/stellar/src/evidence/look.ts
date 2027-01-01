import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { network } from "../network/testnet.ts";
import type { Call, Found, Movement } from "./verify.ts";

const NOT_FOUND = 404;
/** A question that is open for longer counts as unanswered. */
const LONGEST_WAIT_MS = 10_000;
const CONTRACT_CALL = "HostFunctionTypeHostFunctionTypeInvokeContract";

type MovedMoney = Partial<
  Record<"amount" | "asset_type" | "asset_code" | "asset_issuer" | "from" | "to", string>
>;
/** The parts of an answer of Horizon that are used here. */
type Operation = MovedMoney & {
  type: string;
  transaction_successful: boolean;
  created_at: string;
  function?: string;
  parameters?: { value: string }[];
  asset_balance_changes?: MovedMoney[];
};

/** Asks Horizon once and only reads. Throws when there is no answer. */
export async function onStellar(hash: string): Promise<Found> {
  const response = await fetch(
    `${network.horizonUrl}/transactions/${hash}/operations?include_failed=true&limit=200`,
    { signal: AbortSignal.timeout(LONGEST_WAIT_MS) },
  );
  if (response.status === NOT_FOUND) return undefined;
  if (!response.ok) throw new Error(`Stellar answered with ${response.status}`);
  const { _embedded } = (await response.json()) as { _embedded: { records: Operation[] } };
  return readOperations(_embedded.records);
}

export function readOperations(operations: Operation[]): NonNullable<Found> {
  const [first] = operations;
  // Every transaction has an operation, so this is not an answer.
  if (!first) throw new Error("Stellar answered without an operation");
  return {
    isSuccessful: first.transaction_successful,
    at: first.created_at,
    moved: operations.flatMap(movementsOf),
    calls: operations.flatMap(callOf),
  };
}

/** Money that a contract moved is listed below its call. Payments and swaps hold it themselves. */
function movementsOf(operation: Operation): Movement[] {
  return (operation.asset_balance_changes ?? [operation])
    .filter(({ amount }) => amount !== undefined)
    .map(({ amount, asset_type, asset_code, asset_issuer, from, to }) => ({
      amount: amount!,
      asset: asset_type === "native" ? "XLM" : asset_code!,
      ...(asset_issuer && { issuer: asset_issuer }),
      ...(from && { from }),
      ...(to && { to }),
    }));
}

/** The contract and its function come first. What was handed over after them is not read. */
function callOf({ function: kind, parameters = [] }: Operation): Call[] {
  if (kind !== CONTRACT_CALL) return [];
  const [contract, name] = parameters
    .slice(0, 2)
    .map(({ value }) => String(scValToNative(xdr.ScVal.fromXDR(value, "base64"))));
  return [{ contract: contract!, name: name! }];
}
