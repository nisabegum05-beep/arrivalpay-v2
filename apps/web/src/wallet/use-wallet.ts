import { useSyncExternalStore } from "react";
import { newListeners } from "../app/listeners.ts";
import { connect, loadSdk } from "./varial.ts";
import type { WalletState } from "./wallet-state.ts";
import { xlmOf } from "./xlm-of.ts";

/** The wallet that this tab may use for the next demo. A running demo keeps its own. */
let state: WalletState = { phase: "none" };
const { tell, subscribe } = newListeners();

function show(next: WalletState): void {
  state = next;
  tell();
}

const read = () => state;
export const useWallet = (): WalletState => useSyncExternalStore(subscribe, read, read);

export async function connectWallet(): Promise<void> {
  show({ phase: "connecting" });
  const found = loadSdk().then((sdk) => connect(sdk, xlmOf));
  show(await found.catch((): WalletState => ({ phase: "missing" })));
}

/** The wallet forgets this page. An older one cannot do that and only answers with an error. */
export async function disconnectWallet(): Promise<void> {
  show({ phase: "none" });
  await loadSdk()
    .then((sdk) => sdk.disconnect())
    .catch(() => undefined);
}
