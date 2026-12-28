import { Asset, Operation, TransactionBuilder, type Horizon } from "@stellar/stellar-sdk";
import { formatAmount, type IssuedAsset, parseAmount } from "@arrivalpay/core";
import { httpStatus, safeError, StellarError } from "../errors/stellar-error.ts";
import { horizon } from "../network/horizon.ts";
import type { PreparedInvocation } from "../network/invocations.ts";
import { network } from "../network/testnet.ts";
import { transactionHash } from "../network/transactions.ts";
import { accountRecord } from "./account-record.ts";
import { assertAddress, readAccount } from "./account.ts";

/** Ready to sign, for `SigningSession.send`. */
export type PreparedTrustline = PreparedInvocation & {
  /** How much more XLM the account must keep from then on. */
  reserve: string;
  limit: string;
};
export const TRUSTLINE_LIMIT = "1000000.0000000";

export function buildTrustline(
  account: Horizon.AccountResponse,
  asset: IssuedAsset,
  baseReserve: number,
  fee: number,
): PreparedTrustline {
  const snapshot = readAccount(account, asset);
  if (snapshot.assetAccess !== "missing")
    throw new StellarError(
      "TRUSTLINE_EXISTS",
      `This account already has a ${asset.code} trustline. Refresh its status.`,
    );
  if (
    ![baseReserve, fee].every((value) => Number.isSafeInteger(value) && value > 0) ||
    fee > 100_000
  ) {
    throw new StellarError(
      "INVALID_RESPONSE",
      "Network reserve or fee information is unavailable or exceeds the preview fee limit. Try again later.",
    );
  }
  const entries = 2 + account.subentry_count + account.num_sponsoring - account.num_sponsored;
  if (!Number.isSafeInteger(entries) || entries < 0)
    throw new StellarError("INVALID_RESPONSE", "The account reserve could not be verified.");
  const native = account.balances.find((balance) => balance.asset_type === "native")!;
  const available = parseAmount(native.balance) - parseAmount(native.selling_liabilities);
  const required = BigInt(entries + 1) * BigInt(baseReserve) + BigInt(fee);
  if (available < required)
    throw new StellarError(
      "LOW_RESERVE",
      `More Testnet XLM is needed. This account needs at least ${formatAmount(required)} XLM outside selling liabilities to add ${asset.code} access.`,
    );
  const transaction = new TransactionBuilder(account, {
    fee: String(fee),
    networkPassphrase: network.passphrase,
  })
    .addOperation(
      Operation.changeTrust({
        asset: new Asset(asset.code, asset.issuer),
        limit: TRUSTLINE_LIMIT,
      }),
    )
    .setTimeout(180)
    .build();
  return {
    method: "open trustline",
    xdr: transaction.toXDR(),
    sourceAddress: snapshot.address,
    hash: transactionHash(transaction),
    expected: undefined,
    fee: formatAmount(BigInt(fee)),
    reserve: formatAmount(BigInt(baseReserve)),
    limit: TRUSTLINE_LIMIT,
    expiresAt: Number(transaction.timeBounds?.maxTime),
  };
}

export async function prepareTrustline(
  address: string,
  asset: IssuedAsset,
): Promise<PreparedTrustline> {
  assertAddress(address);
  try {
    const [account, ledgers, fee] = await Promise.all([
      accountRecord(address, asset),
      horizon.ledgers().order("desc").limit(1).call(),
      horizon.fetchBaseFee(),
    ]);
    if (account.account_id !== address)
      throw new StellarError("INVALID_RESPONSE", "Stellar returned an unexpected account.");
    const reserve = ledgers.records[0]?.base_reserve_in_stroops;
    if (!reserve)
      throw new StellarError(
        "INVALID_RESPONSE",
        "The network reserve could not be loaded. Please retry.",
      );
    return buildTrustline(account, asset, reserve, fee);
  } catch (error) {
    if (httpStatus(error) === 404)
      throw new StellarError(
        "ACCOUNT_MISSING",
        `Activate your Testnet account with test XLM before enabling ${asset.code}.`,
      );
    throw safeError(error);
  }
}
