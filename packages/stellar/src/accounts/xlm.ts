import type { Horizon } from "@stellar/stellar-sdk";
import { parseAmount } from "@arrivalpay/core";
import { StellarError } from "../errors/stellar-error.ts";

/** 0.01 XLM. A normal payment costs 0.00001. */
const MAX_FEE_STROOPS = 100_000;

/** Every account must keep some XLM, more for each thing that it stores. */
export function checkXlm(
  account: Horizon.AccountResponse,
  { fee, reserve, spend = 0n }: { fee: number; reserve: number; spend?: bigint },
): void {
  const isWhole = [fee, reserve].every((value) => Number.isSafeInteger(value) && value > 0);
  if (!isWhole || fee > MAX_FEE_STROOPS)
    throw new StellarError(
      "INVALID_RESPONSE",
      "The network returned an unusual fee or reserve. Try again later.",
    );
  const { subentry_count, num_sponsoring, num_sponsored } = account;
  const entries = 2 + subentry_count + (num_sponsoring ?? 0) - (num_sponsored ?? 0);
  const native = account.balances.find((balance) => balance.asset_type === "native");
  const free = native ? parseAmount(native.balance) - parseAmount(native.selling_liabilities) : 0n;
  if (free < BigInt(entries) * BigInt(reserve) + BigInt(fee) + spend)
    throw new StellarError(
      "LOW_RESERVE",
      "Keep enough XLM for the reserve of your account and the network fee.",
    );
}
