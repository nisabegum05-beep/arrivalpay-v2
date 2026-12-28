import { Asset, Keypair, rpc, StrKey, xdr } from "@stellar/stellar-sdk";
import { formatAmount, type IssuedAsset, parseAmount } from "@arrivalpay/core";
import { safeError } from "../errors/stellar-error.ts";
import { horizon } from "../network/horizon.ts";
import { sorobanServer } from "../network/rpc.ts";

/** One offer on the network, as its seller names it. */
export type KnownOffer = { seller: string; id: string };
type Rate = { expected: bigint; path: Asset[] };

/**
 * What the offers of the network give for this much XLM now, or nothing when nobody sells. Horizon
 * searches all of them. An offer that the seller has named can also be read from the ledger itself.
 */
export async function bestRate(
  send: bigint,
  asset: IssuedAsset,
  known?: KnownOffer,
): Promise<Rate | undefined> {
  const wanted = new Asset(asset.code, asset.issuer);
  try {
    const search = horizon.strictSendPaths(Asset.native(), formatAmount(send), [wanted]);
    return bestOf((await search.call()).records);
  } catch (error) {
    if (!known) throw safeError(error);
    const offer = await readOffer(known).catch(() => {
      throw safeError(error);
    });
    return offer && rateOf(offer, send, wanted);
  }
}

type Found = {
  destination_amount: string;
  path: { asset_type: string; asset_code: string; asset_issuer: string }[];
};
function bestOf(records: Found[]): Rate | undefined {
  const [best] = records
    .map(({ destination_amount, path }) => ({ expected: parseAmount(destination_amount), path }))
    .sort((a, b) => (a.expected > b.expected ? -1 : 1));
  if (!best) return undefined;
  const path = best.path.map(({ asset_type, asset_code, asset_issuer }) =>
    asset_type === "native" ? Asset.native() : new Asset(asset_code, asset_issuer),
  );
  return { expected: best.expected, path };
}

async function readOffer({ seller, id }: KnownOffer): Promise<xdr.OfferEntry | undefined> {
  const sellerId = Keypair.fromPublicKey(seller).xdrAccountId();
  const key = xdr.LedgerKey.offer(new xdr.LedgerKeyOffer({ sellerId, offerId: BigInt(id) }));
  const [entry] = (await sorobanServer.getLedgerEntries(key)).entries;
  return entry?.val.type === "offer" ? entry.val.value : undefined;
}

/** The price is XLM for one unit of the asset. Like the network, this rounds down. */
function rateOf(
  { selling, buying, amount, price }: xdr.OfferEntry,
  send: bigint,
  wanted: Asset,
): Rate | undefined {
  const fits =
    Asset.fromOperation(selling).equals(wanted) && Asset.fromOperation(buying).isNative();
  const expected = (send * BigInt(price.d)) / BigInt(price.n);
  return fits && expected <= amount ? { expected, path: [] } : undefined;
}

/** The offer that a transaction has made, so that its seller can name it. */
export async function offerMadeBy(hash: string): Promise<KnownOffer | undefined> {
  const found = await sorobanServer.getTransaction(hash);
  if (found.status !== rpc.Api.GetTransactionStatus.SUCCESS) return undefined;
  if (found.resultXdr.result.type !== "txSuccess") return undefined;
  const [operation] = found.resultXdr.result.value;
  if (operation?.type !== "opInner" || operation.value.type !== "manageSellOffer") return undefined;
  const result = operation.value.value;
  if (result.type !== "manageSellOfferSuccess") return undefined;
  const { offer } = result.value;
  if (offer.type !== "manageOfferCreated") return undefined;
  const { sellerId, offerId } = offer.value;
  return { seller: StrKey.encodeEd25519PublicKey(sellerId.value.value), id: String(offerId) };
}
