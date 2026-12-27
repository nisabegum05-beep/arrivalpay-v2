import { formatAmount, parseAmount } from "@arrivalpay/core";
import {
  type CallResult,
  type InvocationResult,
  SorobanError,
  type SorobanErrorCode,
  StellarError,
  type StellarErrorCode,
  transactionUrl,
} from "@arrivalpay/stellar";

export type Print = (line: string) => void;
/** Balances in TESTUSD by holder, as shown and in the order in which they are shown. */
export type Balances = Record<string, string>;
type FeeKind = "setup" | "daily" | "firstDays";

const FEE_TITLES: Record<FeeKind, string> = {
  setup: "Setup, once for each contract",
  daily: "Daily use, all examples together",
  firstDays: "First days and the swap, without the contract",
};
/** Everyone in daily use, in this order. Who paid nothing is shown too: that is a result as well. */
const DAILY_PARTIES = [
  "family",
  "school",
  "agent",
  "checker 1",
  "checker 2",
  "caller of settle",
  "caller of expire",
];
const FIRST_DAYS_PARTIES = ["family", "student", "seller of TESTUSD"];
const nothingYet = (parties: string[]) => new Map(parties.map((who) => [who, 0n]));

/** What each party paid to the network, with the setup apart from daily use. */
export class FeeBook {
  readonly #fees: Record<FeeKind, Map<string, bigint>> = {
    setup: new Map(),
    daily: nothingYet(DAILY_PARTIES),
    firstDays: nothingYet(FIRST_DAYS_PARTIES),
  };

  add(kind: FeeKind, who: string, fee: string): void {
    const fees = this.#fees[kind];
    fees.set(who, (fees.get(who) ?? 0n) + parseAmount(fee));
  }

  lines(): string[] {
    const line = (who: string, fee: bigint) => `  ${who.padEnd(24)} ${formatAmount(fee)} XLM`;
    return (["setup", "daily", "firstDays"] as const).flatMap((kind) => {
      const fees = [...this.#fees[kind]];
      const total = fees.reduce((sum, [, fee]) => sum + fee, 0n);
      return [FEE_TITLES[kind], ...fees.map(([who, fee]) => line(who, fee)), line("total", total)];
    });
  }
}

/** Tells one example step by step. A step that did not happen as expected stops the demo. */
export class Story {
  readonly print: Print;
  readonly fees: FeeBook;
  readonly #feeKind: FeeKind;
  #money: Balances | undefined;

  constructor(title: string, fees: FeeBook, print: Print, feeKind: FeeKind = "daily") {
    this.#feeKind = feeKind;
    this.print = print;
    this.fees = fees;
    print(`\n${title}\n${"-".repeat(title.length)}`);
  }

  /** Starts a part of the example. */
  part(title: string): void {
    this.print(`\n  ${title}`);
  }

  /** Waits for a transaction and shows it only once it is confirmed. */
  async sent<T>(who: string, text: string, call: Promise<CallResult<T>>): Promise<T | undefined> {
    const result = await call;
    confirmed(text, result);
    this.fees.add(this.#feeKind, who, result.fee ?? "0");
    this.print(`  ✓ ${text}\n    ${transactionUrl(result.hash)}`);
    return result.value;
  }

  /**
   * Shows that the contract or the client blocks a call. Nothing is sent, so there is no link. The word "refused"
   * is kept for visas.
   */
  async blocked(
    text: string,
    expected: SorobanErrorCode | StellarErrorCode,
    call: Promise<unknown>,
  ): Promise<void> {
    try {
      await call;
    } catch (error) {
      const isKnown = error instanceof SorobanError || error instanceof StellarError;
      if (!isKnown || error.code !== expected) throw error;
      this.print(`  Blocked, as it should be: ${text}\n    ${error.message}`);
      return;
    }
    throw new Error(`${text}: this should have been blocked, but it was not.`);
  }

  /** Shows what changed since the last call, after checking it against what must be true now. */
  money(now: Balances, expected: Balances): void {
    for (const [who, amount] of Object.entries(expected))
      if (now[who] !== amount)
        throw new Error(`The balance of the ${who} is ${now[who]}, but it should be ${amount}.`);
    const before = this.#money ?? now;
    const amounts = Object.entries(now).map(([who, amount]) => {
      const earlier = before[who] ?? amount;
      return earlier === amount ? `${who} ${amount}` : `${who} ${earlier} → ${amount}`;
    });
    this.print(`    TESTUSD:  ${amounts.join("   ")}`);
    this.#money = now;
  }
}

/** Throws unless the transaction is known to have succeeded. */
export function confirmed(text: string, { state, message, hash }: InvocationResult): void {
  if (state === "confirmed") return;
  const reason = message ?? "The result is not known.";
  throw new Error(`${text}: ${reason} Transaction ${hash}`);
}
