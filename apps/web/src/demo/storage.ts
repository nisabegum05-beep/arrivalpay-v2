import type { IssuedAsset } from "@arrivalpay/core";
import type { SentTransaction } from "@arrivalpay/stellar";
import type { ExampleId } from "../examples/cards.ts";

/** One confirmed transaction of this demo, for the list of proofs. */
export type LogEntry = { id: string; hash: string };

/**
 * What a visitor's tab remembers. The keys are throwaway keys for Testnet, made in this tab. They are
 * kept in `sessionStorage`, so they disappear with the tab, and they are never sent anywhere.
 */
export type SavedDemo = {
  version: 1;
  example: ExampleId;
  contract: string;
  asset: IssuedAsset;
  secrets: Record<string, string>;
  /** The refund file of the family, as text. */
  file?: string;
  log: LogEntry[];
};

const DEMO = "arrivalpay:demo";
const OPEN = "arrivalpay:open:";
const FIELDS = ["example", "contract", "asset", "secrets", "log"];

export function saveDemo(demo: SavedDemo, store: Storage = sessionStorage): void {
  store.setItem(DEMO, JSON.stringify(demo));
}

/** Returns undefined when nothing usable is saved, for example after an update of the website. */
export function loadDemo(store: Storage = sessionStorage): SavedDemo | undefined {
  try {
    const saved = JSON.parse(store.getItem(DEMO) ?? "null") as SavedDemo | null;
    const isUsable = saved?.version === 1 && FIELDS.every((field) => field in saved);
    return isUsable ? saved : undefined;
  } catch {
    return undefined;
  }
}

export function forgetDemo(store: Storage = sessionStorage): void {
  const keys = Array.from({ length: store.length }, (_, index) => store.key(index));
  for (const key of keys) if (key === DEMO || key?.startsWith(OPEN)) store.removeItem(key);
}

/** `id` is the action, such as "claim". */
export type OpenTransaction = SentTransaction & { id: string };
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
