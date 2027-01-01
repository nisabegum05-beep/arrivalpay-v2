import { parseAmount } from "@arrivalpay/core";
import { sleep } from "../network/sleep.ts";
import { onStellar } from "./look.ts";

/** One movement of money. */
export type Movement = {
  amount: string;
  asset: string;
  issuer?: string;
  from?: string;
  to?: string;
};
export type Call = { contract: string; name: string };
/** What Stellar has about a transaction. `undefined` means that there is no such transaction. */
export type Found =
  | {
      isSuccessful: boolean;
      /** When the ledger closed, by its own clock. */
      at: string;
      moved: Movement[];
      calls: Call[];
    }
  | undefined;
export type Look = (hash: string) => Promise<Found>;

/** What we say about a transaction. Only what is named here is compared. */
export type Claim = {
  what: string;
  transaction: string;
  contract?: string;
  call?: string;
} & Partial<Movement>;
/** Without an answer the state is `unknown`, which is never the same as true. */
export type Verdict = { claim: Claim; state: "true" | "false" | "unknown"; at?: string };

const TRIES = 3;
const PAUSE_MS = 2_000;
const AT_ONCE = 4;
const MS_IN_A_SECOND = 1_000;

export async function verify(claim: Claim, look: Look, pauseMs = PAUSE_MS): Promise<Verdict> {
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    try {
      const found = await look(claim.transaction);
      const state = isShownBy(claim, found) ? "true" : "false";
      return { claim, state, ...(found && { at: found.at }) };
    } catch {
      if (attempt < TRIES) await sleep(pauseMs);
    }
  }
  return { claim, state: "unknown" };
}

function isShownBy(claim: Claim, found: Found): boolean {
  if (!found?.isSuccessful) return false;
  return hasCall(claim, found.calls) && hasMovement(claim, found.moved);
}

function hasCall({ contract, call }: Claim, calls: Call[]): boolean {
  if (contract === undefined && call === undefined) return true;
  return calls.some((each) => isSame(contract, each.contract) && isSame(call, each.name));
}

/** All of it must be true of one movement: the right amount to the wrong person is not a refund. */
function hasMovement({ amount, asset, issuer, from, to }: Claim, moved: Movement[]): boolean {
  if (amount === undefined) return true;
  return moved.some(
    (each) =>
      parseAmount(each.amount) === parseAmount(amount) &&
      isSame(asset, each.asset) &&
      isSame(issuer, each.issuer) &&
      isSame(from, each.from) &&
      isSame(to, each.to),
  );
}

const isSame = (said: string | undefined, found: string | undefined) =>
  said === undefined || said === found;

type Options = {
  look?: Look;
  /** How many questions are open at the same time. */
  atOnce?: number;
  pauseMs?: number;
  /** Hears each verdict as soon as it is there. */
  tell?: (verdict: Verdict) => void;
};
export async function verifyAll(claims: readonly Claim[], options: Options = {}) {
  const { look = onStellar, atOnce = AT_ONCE, pauseMs, tell } = options;
  const verdicts = new Array<Verdict>(claims.length);
  // Everyone takes the next claim from the same row.
  const row = claims.entries();
  const work = async () => {
    for (const [index, claim] of row) {
      const verdict = await verify(claim, look, pauseMs);
      verdicts[index] = verdict;
      tell?.(verdict);
    }
  };
  await Promise.all(Array.from({ length: atOnce }, work));
  return verdicts;
}

/** The time between two transactions by the clock of the ledger, once both are proven. */
export function secondsBetween(earlier?: Verdict, later?: Verdict): number | undefined {
  if (earlier?.state !== "true" || later?.state !== "true") return undefined;
  return (Date.parse(later.at!) - Date.parse(earlier.at!)) / MS_IN_A_SECOND;
}
