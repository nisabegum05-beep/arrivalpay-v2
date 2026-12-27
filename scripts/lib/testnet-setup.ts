import { type IssuedAsset } from "@arrivalpay/core";
import {
  horizon,
  network,
  pollResult,
  sorobanServer,
  transactionHash,
  type TransactionResult,
} from "@arrivalpay/stellar";
import { Asset, BASE_FEE, type Keypair, Operation, TransactionBuilder } from "@stellar/stellar-sdk";

const FRIENDBOT_TIMEOUT_MS = 45_000;
const VALID_FOR_SECONDS = 60;
/** Above the minimum, so that a busy Testnet does not hold up the setup. */
const SETUP_FEE_STROOPS = "10000";
const TRUSTLINE_LIMIT = "1000000";

type ClassicOperation = ReturnType<typeof Operation.payment>;

/** Creates the account on Testnet and gives it free test XLM. */
export async function fundAccount(address: string): Promise<void> {
  const response = await fetch(`${network.friendbotUrl}?addr=${address}`, {
    signal: AbortSignal.timeout(FRIENDBOT_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Friendbot could not fund the account: ${response.status}.`);
}

/** Lets the account hold the asset. */
export function openTrustline(account: Keypair, asset: IssuedAsset): Promise<string> {
  const limit = TRUSTLINE_LIMIT;
  return submitClassic(account, Operation.changeTrust({ asset: toSdkAsset(asset), limit }));
}

/** Creates new units of the test asset in the destination account. Only the issuer can do this. */
export function issueAsset(
  issuer: Keypair,
  asset: IssuedAsset,
  destination: string,
  amount: string,
): Promise<string> {
  return submitClassic(
    issuer,
    Operation.payment({ destination, asset: toSdkAsset(asset), amount }),
  );
}

/**
 * Deploys the token contract of the asset. A new asset has no contract until someone does this
 * once, and our contract cannot move the asset without it.
 */
export async function deployAssetContract(
  payer: Keypair,
  asset: IssuedAsset,
): Promise<TransactionResult & { contractId: string }> {
  const source = await sorobanServer.getAccount(payer.publicKey());
  const transaction = new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: network.passphrase,
  })
    .addOperation(Operation.createStellarAssetContract({ asset: toSdkAsset(asset) }))
    .setTimeout(VALID_FOR_SECONDS)
    .build();
  const prepared = await sorobanServer.prepareTransaction(transaction);
  prepared.sign(payer);
  await sorobanServer.sendTransaction(prepared);
  const result = await pollResult(transactionHash(prepared));
  return { ...result, contractId: toSdkAsset(asset).contractId(network.passphrase) };
}

async function submitClassic(signer: Keypair, operation: ClassicOperation): Promise<string> {
  const source = await horizon.loadAccount(signer.publicKey());
  const transaction = new TransactionBuilder(source, {
    fee: SETUP_FEE_STROOPS,
    networkPassphrase: network.passphrase,
  })
    .addOperation(operation)
    .setTimeout(VALID_FOR_SECONDS)
    .build();
  transaction.sign(signer);
  return (await horizon.submitTransaction(transaction)).hash;
}

function toSdkAsset(asset: IssuedAsset): Asset {
  return new Asset(asset.code, asset.issuer);
}
