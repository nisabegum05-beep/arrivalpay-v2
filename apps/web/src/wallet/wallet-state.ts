import { displayAmount } from "@arrivalpay/core";

/** Where the wallet of the visitor stands. */
export type WalletState =
  | { phase: "none" | "connecting" | "missing" | "refused" | "wrong-network" }
  /** `xlm` is null for an account that is new on Testnet, and undefined when it could not be read. */
  | { phase: "connected"; address: string; xlm?: string | null };
export type WalletWords = { title: string; text: string; button: string };

const NAME = "Varial (formerly Freighter)";

export function walletWords(state: WalletState): WalletWords {
  switch (state.phase) {
    case "none":
      return {
        title: "Have a Stellar wallet?",
        text: `Connect ${NAME}, and you sign for the family yourself. Everyone else stays a test account.`,
        button: "Connect wallet",
      };
    case "connecting":
      return {
        title: "Open your wallet",
        text: "It asks you to allow this page.",
        button: "Connecting…",
      };
    case "missing":
      return {
        title: "No wallet found",
        text: `${NAME} is an extension for the browser of a computer. You can go on without one.`,
        button: "Try again",
      };
    case "refused":
      return {
        title: "Your wallet did not say yes",
        text: "Nothing was connected. Unlock it and allow this page, or go on without it.",
        button: "Try again",
      };
    case "wrong-network":
      return {
        title: "Your wallet is on another network",
        text: "Switch it to Testnet, then try again. This demo never uses real money.",
        button: "Try again",
      };
    case "connected":
      return {
        title: "Your wallet is the family now",
        text: `${accountText(shortAddress(state.address), state.xlm)} Pick a decision above.`,
        button: "Disconnect",
      };
  }
}

function accountText(address: string, xlm: string | null | undefined): string {
  if (xlm === null) return `${address} is new on Testnet. It gets free test XLM when you start.`;
  return xlm === undefined ? `${address}.` : `${address} with ${displayAmount(xlm)} XLM.`;
}

/** Both ends, so that it can be compared with what the wallet shows. */
export const shortAddress = (address: string) => `${address.slice(0, 4)}…${address.slice(-4)}`;
