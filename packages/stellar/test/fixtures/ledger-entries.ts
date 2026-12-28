import { Asset, Keypair, xdr } from "@stellar/stellar-sdk";
import { TEST_ASSET } from "./stellar-account.ts";

const owner = (address: string) => Keypair.fromPublicKey(address).xdrAccountId();
const LEDGER = 500;
const entry = (val: xdr.LedgerEntryData) => ({ val, lastModifiedLedgerSeq: LEDGER });

/** An account in the ledger, with 100 XLM. An account that never made an offer has no `offers`. */
export function ledgerAccount(
  address: string,
  {
    offers,
    sponsors = [0, 0],
  }: { offers?: [buying: bigint, selling: bigint]; sponsors?: [number, number] } = {},
) {
  const [numSponsored, numSponsoring] = sponsors;
  const v2 = new xdr.AccountEntryExtensionV2({
    numSponsored,
    numSponsoring,
    signerSponsoringIDs: [],
    ext: xdr.AccountEntryExtensionV2Ext.v0(),
  });
  const v1 = new xdr.AccountEntryExtensionV1({
    liabilities: liabilities(offers ?? [0n, 0n]),
    ext: xdr.AccountEntryExtensionV1Ext.v2(v2),
  });
  return entry(
    xdr.LedgerEntryData.account(
      new xdr.AccountEntry({
        accountId: owner(address),
        balance: 1_000_000_000n,
        seqNum: 77n,
        numSubEntries: 3,
        inflationDest: null,
        flags: 0,
        homeDomain: "",
        thresholds: new Uint8Array([1, 0, 0, 0]),
        signers: [],
        ext: offers ? xdr.AccountEntryExt.v1(v1) : xdr.AccountEntryExt.v0(),
      }),
    ),
  );
}

/** What the account holds of the test asset: 12.5 of at most 1,000. */
export function ledgerTrustline(
  address: string,
  { flags = 1, offers }: { flags?: number; offers?: [buying: bigint, selling: bigint] } = {},
) {
  const v1 =
    offers &&
    new xdr.TrustLineEntryV1({
      liabilities: liabilities(offers),
      ext: xdr.TrustLineEntryV1Ext.v0(),
    });
  return entry(
    xdr.LedgerEntryData.trustline(
      new xdr.TrustLineEntry({
        accountId: owner(address),
        asset: new Asset(TEST_ASSET.code, TEST_ASSET.issuer).toTrustLineXdrObject(),
        balance: 125_000_000n,
        limit: 10_000_000_000n,
        flags,
        ext: v1 ? xdr.TrustLineEntryExt.v1(v1) : xdr.TrustLineEntryExt.v0(),
      }),
    ),
  );
}

/** An offer in the ledger: at first 100 of the test asset, for 4 XLM each. */
export function ledgerOffer({
  seller = TEST_ASSET.issuer,
  id = 7n,
  amount = 1_000_000_000n,
  price = [4, 1],
  selling = new Asset(TEST_ASSET.code, TEST_ASSET.issuer),
  buying = Asset.native(),
}: {
  seller?: string;
  id?: bigint;
  amount?: bigint;
  price?: [n: number, d: number];
  selling?: Asset;
  buying?: Asset;
} = {}) {
  const [n, d] = price;
  return entry(
    xdr.LedgerEntryData.offer(
      new xdr.OfferEntry({
        sellerId: owner(seller),
        offerId: id,
        selling: selling.toXdrObject(),
        buying: buying.toXdrObject(),
        amount,
        price: new xdr.Price({ n, d }),
        flags: 0,
        ext: xdr.OfferEntryExt.v0(),
      }),
    ),
  );
}

export function ledgerData(address: string, dataName: string, text: string) {
  return entry(
    xdr.LedgerEntryData.data(
      new xdr.DataEntry({
        accountId: owner(address),
        dataName,
        dataValue: new TextEncoder().encode(text),
        ext: xdr.DataEntryExt.v0(),
      }),
    ),
  );
}

const liabilities = ([buying, selling]: [bigint, bigint]) =>
  new xdr.Liabilities({ buying, selling });
