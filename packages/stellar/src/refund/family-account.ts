import { type IssuedAsset } from "@arrivalpay/core";
import { type Horizon, StrKey } from "@stellar/stellar-sdk";
import { accountRecord } from "../accounts/account-record.ts";
import { findAssetBalance, receivingRoom } from "../accounts/account.ts";
import { SorobanError } from "../errors/contract-error.ts";
import { httpStatus, safeError } from "../errors/stellar-error.ts";

export type FamilyRules = {
  contract: string;
  school: string;
  agent: string;
  token: string;
  asset: IssuedAsset;
  amount: bigint;
};

/** The value that SEP-29 gives an account whose payments need a memo: "1" in base64. */
const MEMO_REQUIRED = "MQ==";

/**
 * Checked before a school signs. The address in a promise can never be changed, so an account that
 * cannot receive the money would only show up after a refusal.
 */
export async function checkFamilyAccount(family: string, rules: FamilyRules): Promise<void> {
  checkAddress(family, rules);
  const account = await loadFamily(family, rules.asset);
  const held = findAssetBalance(account, rules.asset);
  if (account.data_attr?.["config.memo_required"] === MEMO_REQUIRED)
    throw wrong(
      "needs a memo with each payment, like an exchange account. Use an account that belongs to the family.",
    );
  if (!held)
    throw wrong(`has no trustline for ${rules.asset.code}. The family must open one first.`);
  if (!held.is_authorized) throw wrong(`is frozen for ${rules.asset.code} by the issuer.`);
  if (receivingRoom(held) < rules.amount)
    throw wrong(
      `has no room for this amount. The family must raise its ${rules.asset.code} limit.`,
    );
}

function checkAddress(family: string, { contract, school, agent, token, asset }: FamilyRules) {
  if (family.startsWith("M"))
    throw wrong("starts with M. Such an address can belong to an exchange. Use one with G.");
  if (family.startsWith("C"))
    throw wrong("starts with C, so it is a contract. Use an account with G.");
  if (!StrKey.isValidEd25519PublicKey(family)) throw wrong("is not a valid Stellar address.");
  const others = { school, agent, "issuer of the asset": asset.issuer, contract, token };
  const same = Object.entries(others).find(([, address]) => address === family);
  if (same) throw wrong(`is the account of the ${same[0]}.`);
}

async function loadFamily(family: string, asset: IssuedAsset): Promise<Horizon.AccountResponse> {
  try {
    return await accountRecord(family, asset);
  } catch (error) {
    if (httpStatus(error) === 404) throw wrong("does not exist on Testnet yet.");
    throw safeError(error);
  }
}

function wrong(reason: string): SorobanError {
  return new SorobanError("FAMILY_ACCOUNT", `The family account ${reason}`);
}
