import { Asset, type Horizon, Operation } from "@stellar/stellar-sdk";
import { formatAmount, type IssuedAsset, parseAmount } from "@arrivalpay/core";
import { findAssetBalance, loadOwnAccount, receivingRoom } from "../accounts/account.ts";
import { checkXlm } from "../accounts/xlm.ts";
import { safeError, StellarError } from "../errors/stellar-error.ts";
import { prepareClassic } from "../network/classic.ts";
import { horizon } from "../network/horizon.ts";
import { newestLedger } from "../network/newest-ledger.ts";
import type { SigningSession } from "../network/session.ts";
import type { InvocationResult } from "../network/submission.ts";

/** What a person must see before turning XLM into another asset. */
export type SwapQuote = {
  /** Exactly this much XLM is sent. */
  send: string;
  asset: IssuedAsset;
  /** What the offers of the network would give now. */
  expected: string;
  /** If less than this would arrive, nothing happens at all. */
  atLeast: string;
  fee: string;
};

/** How far the rate may move between the quote and the swap. */
const SLIPPAGE_PERCENT = 2n;

/** Asks what the offers of the network give for XLM. Nothing is signed. */
export async function quoteSwap(
  address: string,
  xlm: string,
  asset: IssuedAsset,
): Promise<SwapQuote> {
  const send = parseAmount(xlm);
  if (send <= 0n) throw new Error("The amount must be more than zero.");
  const { expected, fee } = await readMarket(address, send, asset);
  const atLeast = (expected * (100n - SLIPPAGE_PERCENT)) / 100n;
  if (atLeast === 0n) throw noOffer(asset);
  return {
    send: formatAmount(send),
    asset,
    expected: formatAmount(expected),
    atLeast: formatAmount(atLeast),
    fee: formatAmount(BigInt(fee)),
  };
}

/** Swaps on the terms of a quote. The network itself refuses to deliver less than `atLeast`. */
export async function swapXlm(
  session: SigningSession,
  { send, asset, atLeast }: SwapQuote,
): Promise<Omit<InvocationResult, "value">> {
  return session.send(async () => {
    const market = await readMarket(session.address, parseAmount(send), asset);
    if (market.expected < parseAmount(atLeast))
      throw new StellarError(
        "RATE_CHANGED",
        `The rate has changed, and less than ${atLeast} ${asset.code} would arrive. Nothing was sent. Ask for a new quote.`,
      );
    const operation = Operation.pathPaymentStrictSend({
      sendAsset: Asset.native(),
      sendAmount: send,
      destination: session.address,
      destAsset: new Asset(asset.code, asset.issuer),
      destMin: atLeast,
      path: market.path,
    });
    return prepareClassic("swap", market.account, operation, market);
  });
}

/** The best offer now, after checking that this account can send the XLM and take the asset. */
async function readMarket(address: string, send: bigint, asset: IssuedAsset) {
  const ledger = await newestLedger();
  const wanted = new Asset(asset.code, asset.issuer);
  const [account, fee, paths] = await Promise.all([
    loadOwnAccount(address, asset),
    horizon.fetchBaseFee().catch(failSafely),
    horizon.strictSendPaths(Asset.native(), formatAmount(send), [wanted]).call().catch(failSafely),
  ]);
  const [best] = paths.records
    .map(({ destination_amount, path }) => ({ expected: parseAmount(destination_amount), path }))
    .sort((a, b) => (a.expected > b.expected ? -1 : 1));
  if (!best) throw noOffer(asset);
  checkCanReceive(account, asset, best.expected);
  checkXlm(account, { fee, reserve: ledger.base_reserve_in_stroops, spend: send });
  const path = best.path.map(({ asset_type, asset_code, asset_issuer }) =>
    asset_type === "native" ? Asset.native() : new Asset(asset_code, asset_issuer),
  );
  return { account, fee, ledger, expected: best.expected, path };
}

function checkCanReceive(
  account: Horizon.AccountResponse,
  asset: IssuedAsset,
  amount: bigint,
): void {
  const held = findAssetBalance(account, asset);
  if (!held?.is_authorized)
    throw new StellarError(
      "NO_TRUSTLINE",
      `Your account has no trustline for ${asset.code}, or it is frozen. Open one first.`,
    );
  if (receivingRoom(held) < amount)
    throw new StellarError("NO_TRUSTLINE", `Your account has no room for so much ${asset.code}.`);
}

function noOffer(asset: IssuedAsset): StellarError {
  return new StellarError("NO_OFFER", `Nobody offers ${asset.code} for this much XLM now.`);
}

function failSafely(error: unknown): never {
  throw safeError(error);
}
