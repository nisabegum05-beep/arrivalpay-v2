import { network, type Signer } from "@arrivalpay/stellar";
import { SentenceError } from "../demo/action.ts";
import type { WalletState } from "./wallet-state.ts";

type Answer<Value> = Promise<Value & { error?: unknown }>;
/** What this website uses of `@stellar/varial-sdk`. The type of its errors is missing in the package. */
export type WalletSdk = {
  isConnected: () => Answer<{ isConnected: boolean }>;
  requestAccess: () => Answer<{ address: string }>;
  getNetworkDetails: () => Answer<{ networkPassphrase: string }>;
  signTransaction: (
    xdr: string,
    options: { networkPassphrase: string; address: string },
  ) => Answer<{ signedTxXdr: string }>;
  disconnect: () => Answer<object>;
};
type Problem = "missing" | "refused" | "wrong-network";

/** Loaded only for someone who asks for it. */
export const loadSdk = async (): Promise<WalletSdk> =>
  (await import("@stellar/varial-sdk")).default;

/** Asks the visitor to allow this page, and reads what the account holds. */
export async function connect(
  sdk: WalletSdk,
  xlmOf: (address: string) => Promise<string | null>,
): Promise<WalletState> {
  const wallet = await openWallet(sdk);
  if ("problem" in wallet) return { phase: wallet.problem };
  const { address } = wallet;
  return { phase: "connected", address, xlm: await xlmOf(address).catch(() => undefined) };
}

/** The wallet only opens a window when it is locked or does not know this page yet. */
async function openWallet(sdk: WalletSdk): Promise<{ address: string } | { problem: Problem }> {
  // A wallet that is not there never answers the other questions.
  const { isConnected } = await sdk.isConnected();
  if (!isConnected) return { problem: "missing" };
  const { address, error } = await sdk.requestAccess();
  if (error || !address) return { problem: "refused" };
  const { networkPassphrase } = await sdk.getNetworkDetails();
  return networkPassphrase === network.passphrase ? { address } : { problem: "wrong-network" };
}

const PROBLEMS: Record<Problem, string> = {
  missing: "Your wallet did not answer. Open it, then try again. Nothing was sent.",
  refused: "Your wallet did not say yes. Unlock it and allow this page. Nothing was sent.",
  "wrong-network": "Your wallet is on another network. Switch it to Testnet. Nothing was sent.",
};

/** Someone who signs in a wallet. The key never leaves it. */
export type WalletSigner = Signer & {
  /** Throws a `SentenceError` when the wallet could not sign now. */
  check: () => Promise<void>;
};

export function walletSigner(address: string, load = loadSdk): WalletSigner {
  const ready = async (): Promise<WalletSdk> => {
    const sdk = await load();
    const wallet = await openWallet(sdk);
    if ("problem" in wallet) throw new SentenceError(PROBLEMS[wallet.problem]);
    if (wallet.address !== address)
      throw new SentenceError(
        "Your wallet shows another account. Switch back to the one of this demo. Nothing was sent.",
      );
    return sdk;
  };
  return {
    address,
    check: async () => void (await ready()),
    sign: async ({ xdr }) => {
      // Once more, because the network could have been changed since the check.
      const sdk = await ready();
      const options = { networkPassphrase: network.passphrase, address };
      const { signedTxXdr, error } = await sdk.signTransaction(xdr, options);
      if (error || !signedTxXdr) throw new SentenceError("The transaction was not signed.");
      return signedTxXdr;
    },
  };
}
