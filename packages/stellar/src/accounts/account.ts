import { StrKey, type Horizon } from "@stellar/stellar-sdk";
import { type IssuedAsset, parseAmount } from "@arrivalpay/core";
import { httpStatus, safeError, StellarError } from "../errors/stellar-error.ts";
import { accountRecord } from "./account-record.ts";

export type AccountSnapshot = {
  address: string;
  xlm: string;
  assetBalance: string | null;
  assetAccess: "missing" | "authorized" | "restricted" | "full";
  assetLimit: string | null;
  ledger: number;
};

export function assertAddress(address: string) {
  if (!StrKey.isValidEd25519PublicKey(address)) {
    throw new StellarError(
      "INVALID_RESPONSE",
      "The wallet did not return a valid Stellar account address.",
    );
  }
}

/** Compares the issuer as well as the code, so an asset that only copies the name is not found. */
export function findAssetBalance(
  account: Pick<Horizon.AccountResponse, "balances">,
  asset: IssuedAsset,
): Horizon.HorizonApi.BalanceLineAsset | undefined {
  return account.balances.find(
    (balance): balance is Horizon.HorizonApi.BalanceLineAsset =>
      (balance.asset_type === "credit_alphanum4" || balance.asset_type === "credit_alphanum12") &&
      balance.asset_code === asset.code &&
      balance.asset_issuer === asset.issuer,
  );
}

/** How much more the account can take in. Open buy offers already use part of its limit. */
export function receivingRoom(held: Horizon.HorizonApi.BalanceLineAsset): bigint {
  return parseAmount(held.limit) - parseAmount(held.balance) - parseAmount(held.buying_liabilities);
}

export function readAccount(
  account: Pick<Horizon.AccountResponse, "account_id" | "balances" | "last_modified_ledger">,
  asset: IssuedAsset,
): AccountSnapshot {
  assertAddress(account.account_id);
  const native = account.balances.find((balance) => balance.asset_type === "native");
  const held = findAssetBalance(account, asset);
  if (!native)
    throw new StellarError(
      "INVALID_RESPONSE",
      "Stellar returned an incomplete account. Refresh before continuing.",
    );
  parseAmount(native.balance);
  if (held) {
    return {
      address: account.account_id,
      xlm: native.balance,
      assetBalance: held.balance,
      assetLimit: held.limit,
      assetAccess: !held.is_authorized
        ? "restricted"
        : receivingRoom(held) <= 0n
          ? "full"
          : "authorized",
      ledger: account.last_modified_ledger,
    };
  }
  return {
    address: account.account_id,
    xlm: native.balance,
    assetBalance: null,
    assetLimit: null,
    assetAccess: "missing",
    ledger: account.last_modified_ledger,
  };
}

export async function loadAccount(
  address: string,
  asset: IssuedAsset,
): Promise<AccountSnapshot | null> {
  assertAddress(address);
  try {
    const account = await accountRecord(address, asset);
    if (account.account_id !== address)
      throw new StellarError(
        "INVALID_RESPONSE",
        "Stellar returned a different account. Please refresh.",
      );
    return readAccount(account, asset);
  } catch (error) {
    if (httpStatus(error) === 404) return null;
    throw safeError(error);
  }
}

/** Loads an account that must exist. `missing` says what to do if it does not. */
export async function loadExisting(
  address: string,
  asset: IssuedAsset,
  missing: () => Error,
): Promise<Horizon.AccountResponse> {
  try {
    return await accountRecord(address, asset);
  } catch (error) {
    throw httpStatus(error) === 404 ? missing() : safeError(error);
  }
}

export function loadOwnAccount(
  address: string,
  asset: IssuedAsset,
): Promise<Horizon.AccountResponse> {
  return loadExisting(
    address,
    asset,
    () => new StellarError("ACCOUNT_MISSING", "Your account does not exist yet."),
  );
}
