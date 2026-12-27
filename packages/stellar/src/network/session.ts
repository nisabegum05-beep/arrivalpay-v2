import type { xdr } from "@stellar/stellar-sdk";
import { SorobanError } from "../errors/contract-error.ts";
import { MAX_FEE_STROOPS, prepareInvocation, type PreparedInvocation } from "./invocations.ts";
import { sorobanServer } from "./rpc.ts";
import {
  hasSentAnything,
  type InvocationResult,
  invocationStatus,
  submitInvocation,
} from "./submission.ts";
import { network } from "./testnet.ts";

/**
 * Whoever signs, such as a wallet in the browser. The key stays there: this package only hands
 * over a transaction and gets it back signed.
 */
export type Signer = {
  address: string;
  /** Shows the call and its fee, and resolves to the signed transaction as XDR text. */
  sign: (prepared: PreparedInvocation) => Promise<string>;
};
export type SentTransaction = Pick<PreparedInvocation, "hash" | "expiresAt">;

/**
 * Sends the transactions of one account, one at a time. While the result of one is unknown it
 * refuses the next, because the first may still run.
 */
export class SigningSession {
  readonly address: string;
  readonly #sign: Signer["sign"];
  #unresolved: SentTransaction | undefined;
  #isBusy = false;

  /** Pass what `unresolved` gave before a restart, so that an open question is not forgotten. */
  constructor(signer: Signer, unresolved?: SentTransaction) {
    this.address = signer.address;
    this.#sign = signer.sign;
    this.#unresolved = unresolved;
  }

  /** The transaction whose result is not known yet. Keep it if the page may be closed. */
  get unresolved(): SentTransaction | undefined {
    return this.#unresolved;
  }

  /** Calls a contract. */
  async run(
    method: string,
    operation: xdr.Operation,
    feeLimit = MAX_FEE_STROOPS,
  ): Promise<InvocationResult> {
    return this.send(() => prepareInvocation(method, operation, this.address, feeLimit));
  }

  /**
   * Prepares a transaction, has it signed and sends it. What `prepare` finds on the chain stays
   * true for this account until then, because nothing else is sent in between.
   */
  async send(prepare: () => Promise<PreparedInvocation>): Promise<InvocationResult> {
    if (this.#isBusy)
      throw new SorobanError("NOT_CONFIRMED", "Another transaction is still being sent.");
    this.#isBusy = true;
    try {
      await this.#resolveEarlier();
      await assertTestnet();
      const prepared = await prepare();
      const signed = await this.#sign(prepared).catch(() => {
        throw new SorobanError(
          "WALLET_REJECTED",
          "The transaction was not signed. Nothing was sent.",
        );
      });
      return await this.#submit(prepared, signed);
    } finally {
      this.#isBusy = false;
    }
  }

  async #submit(prepared: PreparedInvocation, signed: string): Promise<InvocationResult> {
    this.#unresolved = { hash: prepared.hash, expiresAt: prepared.expiresAt };
    let result: InvocationResult | undefined;
    try {
      result = await submitInvocation(prepared, signed);
      return result;
    } finally {
      // An error is only thrown for a wrong signature, before anything is sent.
      if (result?.state !== "pending") this.#unresolved = undefined;
    }
  }

  async #resolveEarlier(): Promise<void> {
    if (!this.#unresolved) return;
    const { hash, expiresAt } = this.#unresolved;
    const isKnown = await invocationStatus(hash, expiresAt).then(
      ({ state }) => state !== "pending",
      () => false,
    );
    if (!isKnown)
      throw new SorobanError(
        "NOT_CONFIRMED",
        `Your earlier transaction ${hash} is not confirmed yet. Nothing new was sent. Try again in a few minutes.`,
      );
    this.#unresolved = undefined;
  }
}

async function assertTestnet(): Promise<void> {
  const answer = await sorobanServer.getNetwork().catch(() => undefined);
  if (answer?.passphrase === network.passphrase) return;
  const effect = hasSentAnything()
    ? "This step was not signed. Steps that were completed before it stay on the chain."
    : "Nothing was signed.";
  throw new SorobanError(
    "WRONG_NETWORK",
    `The server did not confirm that this is Stellar Testnet. ${effect}`,
  );
}
