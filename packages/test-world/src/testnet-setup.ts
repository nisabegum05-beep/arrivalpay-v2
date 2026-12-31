import type { IssuedAsset } from "@arrivalpay/core";
import {
  type CallResult,
  type InvocationResult,
  type KnownOffer,
  loadOwnAccount,
  network,
  newestLedger,
  offerMadeBy,
  prepareClassic,
  type Signer,
  SigningSession,
  sorobanServer,
  submitInvocation,
  VALID_FOR_SECONDS,
} from "@arrivalpay/stellar";
import {
  Account,
  Asset,
  Keypair,
  Operation,
  type Transaction,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { SetupError } from "./confirmed.ts";

const FRIENDBOT_TIMEOUT_MS = 45_000;
const FRIENDBOT_TRIES = 3;
const ASK_AGAIN_MS = 3_000;
/** Above the minimum, so that a busy Testnet does not hold up the setup. */
const FEE_PER_OPERATION = "10000";
/** Friendbot gives 10,000. Enough for the rent of the contract code, which can reach 40 XLM. */
const STARTING_XLM = "200";
const TRUSTLINE_LIMIT = "1000000";

type AskFriendbot = (address: string, options: RequestInit) => Promise<Response>;
export type Accounts = {
  /** Already funded. Creates and pays for all others. */
  funder: Keypair;
  issuer: Keypair;
  assetCode: string;
  /** Accounts that can hold the asset, with what each one starts with. */
  holders: { key: Keypair; amount: string }[];
  others: Keypair[];
};

/** Creates one account on Testnet with free test XLM. */
export async function fundAccount(
  address: string,
  ask: AskFriendbot = fetch,
  pauseMs = ASK_AGAIN_MS,
): Promise<void> {
  let reason = "no answer";
  for (let attempt = 1; attempt <= FRIENDBOT_TRIES; attempt++) {
    const answer = await ask(`${network.friendbotUrl}?addr=${address}`, {
      signal: AbortSignal.timeout(FRIENDBOT_TIMEOUT_MS),
    }).catch(() => undefined);
    if (answer?.ok || (answer && (await isFunded(answer)))) return;
    if (answer) reason = `HTTP ${answer.status}`;
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
  throw new SetupError(
    `Friendbot, which gives out free test XLM, could not create an account (${reason}). Try again in a few minutes.`,
  );
}

/** An earlier try has worked and only its answer was lost. */
async function isFunded(answer: Response): Promise<boolean> {
  return /already funded/.test(await answer.text().catch(() => ""));
}

/** One transaction for all accounts, because Friendbot limits how often it can be asked. */
export async function createAccounts(accounts: Accounts): Promise<InvocationResult> {
  const { funder } = accounts;
  const source = await sorobanServer.getAccount(funder.publicKey());
  const xdr = accountsTransaction(source.sequenceNumber(), accounts);
  const { timeBounds } = TransactionBuilder.fromXDR(xdr, network.passphrase) as Transaction;
  const expiresAt = Number(timeBounds?.maxTime);
  return submitInvocation({ xdr, sourceAddress: funder.publicKey(), expiresAt }, xdr);
}

/** Signed by everyone who gets a trustline, by the issuer and by the funder. */
export function accountsTransaction(
  sequence: string,
  { funder, issuer, assetCode, holders, others }: Accounts,
): string {
  const asset = new Asset(assetCode, issuer.publicKey());
  const builder = new TransactionBuilder(new Account(funder.publicKey(), sequence), {
    fee: FEE_PER_OPERATION,
    networkPassphrase: network.passphrase,
  }).setTimeout(VALID_FOR_SECONDS);
  for (const key of [issuer, ...holders.map((holder) => holder.key), ...others])
    builder.addOperation(
      Operation.createAccount({ destination: key.publicKey(), startingBalance: STARTING_XLM }),
    );
  for (const { key } of holders)
    builder.addOperation(
      Operation.changeTrust({ asset, limit: TRUSTLINE_LIMIT, source: key.publicKey() }),
    );
  for (const { key, amount } of holders.filter((holder) => holder.amount !== "0"))
    builder.addOperation(
      Operation.payment({
        destination: key.publicKey(),
        asset,
        amount,
        source: issuer.publicKey(),
      }),
    );
  const transaction = builder.build();
  transaction.sign(funder, issuer, ...holders.map((holder) => holder.key));
  return transaction.toXDR();
}

/**
 * Deploys the token contract of the asset. A new asset has no contract until someone does this
 * once, and our contract cannot move the asset without it.
 */
export function deployAssetContract(payer: Keypair, asset: IssuedAsset): Promise<InvocationResult> {
  const session = new SigningSession(keypairSigner(payer));
  const operation = Operation.createStellarAssetContract({
    asset: new Asset(asset.code, asset.issuer),
  });
  return session.run("create asset contract", operation);
}

/**
 * Offers the asset for XLM, so that there is something to swap with. `price` is XLM for one unit.
 * The result names the offer, so that a buyer can find it.
 */
export async function offerAsset(
  issuer: Keypair,
  asset: IssuedAsset,
  { amount, price }: { amount: string; price: string },
): Promise<CallResult<KnownOffer>> {
  const operation = Operation.manageSellOffer({
    selling: new Asset(asset.code, asset.issuer),
    buying: Asset.native(),
    amount,
    price,
  });
  const result = await new SigningSession(keypairSigner(issuer)).send(async () => {
    const ledger = await newestLedger();
    const account = await loadOwnAccount(issuer.publicKey(), asset);
    return prepareClassic("offer", account, operation, { fee: Number(FEE_PER_OPERATION), ledger });
  });
  // Without its name a buyer can still search for the offer.
  return { ...result, value: await offerMadeBy(result.hash).catch(() => undefined) };
}

/** Signs with a key that a script holds in memory. A web page passes its wallet instead. */
export function keypairSigner(key: Keypair): Signer {
  return {
    address: key.publicKey(),
    sign: ({ xdr }) => {
      const transaction = TransactionBuilder.fromXDR(xdr, network.passphrase);
      transaction.sign(key);
      return Promise.resolve(transaction.toXDR());
    },
  };
}

/** The same for a browser tab, which keeps its throwaway keys as text to survive a reload. */
export function signerOf(secret: string): Signer {
  return keypairSigner(Keypair.fromSecret(secret));
}
