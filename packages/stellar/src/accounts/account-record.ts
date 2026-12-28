import { Asset, Horizon, Keypair, type rpc, xdr } from "@stellar/stellar-sdk";
import { formatAmount, type IssuedAsset } from "@arrivalpay/core";
import { httpStatus } from "../errors/stellar-error.ts";
import { horizon } from "../network/horizon.ts";
import { sorobanServer } from "../network/rpc.ts";

/** Under this name an account keeps that its payments need a memo (SEP-29). */
const MEMO_REQUIRED = "config.memo_required";
/** The bit in the flags of a trustline that lets the account hold and send the asset. */
const AUTHORIZED = 1;

/**
 * Asks Horizon for an account. When Horizon has no answer, the same account is read from the ledger
 * over RPC, so that a refund does not depend on one server. That record has only what this package
 * uses: the XLM, `asset`, the reserve and the memo rule.
 */
export async function accountRecord(
  address: string,
  asset?: IssuedAsset,
): Promise<Horizon.AccountResponse> {
  try {
    return await horizon.loadAccount(address);
  } catch (error) {
    // This is an answer: nobody has opened the account yet.
    if (httpStatus(error) === 404) throw error;
    const entries = await ledgerEntries(address, asset).catch(() => {
      throw error;
    });
    return fromLedger(address, entries, asset);
  }
}

/** All of them in one question, so that they belong to the same ledger. */
async function ledgerEntries(address: string, asset?: IssuedAsset) {
  const accountId = Keypair.fromPublicKey(address).xdrAccountId();
  const keys: xdr.LedgerKey[] = [
    xdr.LedgerKey.account(new xdr.LedgerKeyAccount({ accountId })),
    xdr.LedgerKey.data(new xdr.LedgerKeyData({ accountId, dataName: MEMO_REQUIRED })),
  ];
  if (asset) {
    const line = new Asset(asset.code, asset.issuer).toTrustLineXdrObject();
    keys.push(xdr.LedgerKey.trustline(new xdr.LedgerKeyTrustLine({ accountId, asset: line })));
  }
  return (await sorobanServer.getLedgerEntries(...keys)).entries;
}

function fromLedger(
  address: string,
  entries: rpc.Api.LedgerEntryResult[],
  asset?: IssuedAsset,
): Horizon.AccountResponse {
  const found = entries.map(({ val }) => val);
  const account = found.find((entry) => entry.type === "account")?.value;
  const held = found.find((entry) => entry.type === "trustline")?.value;
  const memo = found.find((entry) => entry.type === "data")?.value;
  if (!account) throw Object.assign(new Error("The account does not exist."), { status: 404 });
  const extra = account.ext.type === "v1" ? account.ext.value : undefined;
  const sponsors = extra?.ext.type === "v2" ? extra.ext.value : undefined;
  const native = {
    asset_type: "native",
    balance: formatAmount(account.balance),
    ...liabilities(extra),
  };
  return new Horizon.AccountResponse({
    account_id: address,
    sequence: String(account.seqNum),
    subentry_count: account.numSubEntries,
    num_sponsoring: sponsors?.numSponsoring ?? 0,
    num_sponsored: sponsors?.numSponsored ?? 0,
    last_modified_ledger: entries[0]?.lastModifiedLedgerSeq,
    balances: asset && held ? [native, balanceLine(asset, held)] : [native],
    data_attr: memo ? { [MEMO_REQUIRED]: btoa(String.fromCharCode(...memo.dataValue.value)) } : {},
  } as unknown as Horizon.ServerApi.AccountRecord);
}

function balanceLine({ code, issuer }: IssuedAsset, held: xdr.TrustLineEntry) {
  return {
    asset_type: new Asset(code, issuer).getAssetType(),
    asset_code: code,
    asset_issuer: issuer,
    balance: formatAmount(held.balance),
    limit: formatAmount(held.limit),
    ...liabilities(held.ext.type === "v1" ? held.ext.value : undefined),
    is_authorized: (held.flags & AUTHORIZED) !== 0,
  };
}

/** What open offers already keep. An entry has this part only after its first offer. */
function liabilities(extra?: { liabilities: xdr.Liabilities }) {
  const { buying, selling } = extra?.liabilities ?? { buying: 0n, selling: 0n };
  return { buying_liabilities: formatAmount(buying), selling_liabilities: formatAmount(selling) };
}
