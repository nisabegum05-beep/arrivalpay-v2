import type { IssuedAsset } from "@arrivalpay/core";
import type { SentTransaction } from "@arrivalpay/stellar";
import type { DemoId } from "../examples/cards.ts";
import type { PaymentId } from "./payments.ts";
import type { ActionId } from "./state.ts";

/** One confirmed transaction of this demo, for the list of proofs. */
export type LogEntry = {
  id: ActionId;
  hash: string;
  /** Units that a debt was paid with. Only the contract knows them, because of the late fee. */
  paid?: string;
};

/** Of all calls, only `pay` returns an amount. */
export function entryOf(
  id: ActionId,
  { hash, value }: { hash: string; value?: unknown },
): LogEntry {
  return typeof value === "bigint" ? { id, hash, paid: String(value) } : { id, hash };
}

/**
 * What a visitor's tab remembers. The keys are throwaway keys for Testnet, made in this tab. They are
 * kept in `sessionStorage`, so they disappear with the tab, and they are never sent anywhere.
 */
export type SavedDemo = {
  version: 2;
  example: DemoId;
  contract: string;
  asset: IssuedAsset;
  secrets: Record<string, string>;
  /** The address of the visitor's wallet, which signs for the family. Its key is never here. */
  wallet?: string;
  /** The accounts of the demo merchants. */
  sellers: Record<string, string>;
  /** The setup is over. Until then it goes on where it has stopped. */
  isReady?: boolean;
  /** The refund file of the family, as text. */
  file?: string;
  /** The payment links that somebody in this demo has made. */
  links: Partial<Record<PaymentId, string>>;
  log: LogEntry[];
};

const DEMO = "arrivalpay:demo";
const OPEN = "arrivalpay:open:";
const FIELDS = ["example", "contract", "asset", "secrets", "sellers", "links", "log"];

export function saveDemo(demo: SavedDemo, store: Storage = sessionStorage): void {
  store.setItem(DEMO, JSON.stringify(demo));
}

/** Returns undefined when nothing usable is saved, for example after an update of the website. */
export function loadDemo(store: Storage = sessionStorage): SavedDemo | undefined {
  try {
    const saved = JSON.parse(store.getItem(DEMO) ?? "null") as SavedDemo | null;
    const isUsable = saved?.version === 2 && FIELDS.every((field) => field in saved);
    return isUsable ? saved : undefined;
  } catch {
    return undefined;
  }
}

export function forgetDemo(store: Storage = sessionStorage): void {
  const keys = Array.from({ length: store.length }, (_, index) => store.key(index));
  for (const key of keys) if (key === DEMO || key?.startsWith(OPEN)) store.removeItem(key);
}

export type OpenTransaction = SentTransaction & { id: ActionId };
export type OpenTransactions = {
  of: (address: string) => OpenTransaction | undefined;
  keep: (address: string, transaction: OpenTransaction) => void;
  forget: (address: string) => void;
};

/** The transactions whose result is not known yet, by account. They must survive a reload. */
export function openTransactions(store: Storage = sessionStorage): OpenTransactions {
  return {
    of: (address) => {
      const saved = store.getItem(OPEN + address);
      return saved ? (JSON.parse(saved) as OpenTransaction) : undefined;
    },
    keep: (address, { id, hash, expiresAt }) =>
      store.setItem(OPEN + address, JSON.stringify({ id, hash, expiresAt })),
    forget: (address) => store.removeItem(OPEN + address),
  };
}
