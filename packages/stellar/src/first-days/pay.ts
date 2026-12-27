import {
  checkRecipient,
  checkRequest,
  formatAmount,
  type IssuedAsset,
  parseAmount,
  type PaymentRequest,
  requestHash,
} from "@arrivalpay/core";
import { StellarError } from "../errors/stellar-error.ts";
import { newestLedger } from "../network/newest-ledger.ts";
import type { SigningSession } from "../network/session.ts";
import { type InvocationResult, invocationStatus } from "../network/submission.ts";
import { searchPayments } from "./find-payment.ts";
import { preparePayment } from "./prepare-payment.ts";

export type PaymentResult = Omit<InvocationResult, "value"> & {
  /** True when nothing was sent now, because this request had its payment before. */
  alreadyPaid: boolean;
  paidBy: string;
  /** Unix seconds after which a payment that is still `pending` can no longer run. */
  expiresAt?: number;
};
type OpenPayment = PaymentResult & { expiresAt: number };

// By the hash of the request and for the whole program, because two sessions could pay the same
// request. Another program or device is not seen here, only its payment on the chain.
const running = new Map<string, Promise<PaymentResult>>();
const open = new Map<string, OpenPayment>();

/**
 * Pays a request once. Calls that come while it is being paid get the same result, and a request
 * that was paid before is not paid again. Without a finished search nothing is sent.
 */
export function payRequest(
  session: SigningSession,
  request: PaymentRequest,
  asset: IssuedAsset,
): Promise<PaymentResult> {
  const id = requestHash(request);
  const started = running.get(id);
  if (started) return started;
  const payment = payOnce(session, request, asset, id).finally(() => running.delete(id));
  running.set(id, payment);
  return payment;
}

/** Sends money to a student. Every call is a new payment. */
export async function sendToStudent(
  session: SigningSession,
  student: string,
  amount: string,
  asset: IssuedAsset,
): Promise<Omit<InvocationResult, "value">> {
  const to = checkRecipient(student);
  const units = parseAmount(amount);
  if (units <= 0n) throw new Error("The amount must be more than zero.");
  const payment = { from: session.address, to, amount: formatAmount(units), asset };
  return session.send(async () => preparePayment(payment, await newestLedger()));
}

async function payOnce(
  session: SigningSession,
  request: PaymentRequest,
  asset: IssuedAsset,
  id: string,
): Promise<PaymentResult> {
  const earlier = await lookUpOpen(id);
  if (earlier) return earlier;

  let expiresAt = 0;
  try {
    const sent = await session.send(async () => {
      const prepared = await prepareOnce(session.address, request, asset, id);
      expiresAt = prepared.expiresAt;
      return prepared;
    });
    const { hash, state, message, fee } = sent;
    const own = { hash, state, message, fee, alreadyPaid: false, paidBy: session.address };
    if (state === "pending") open.set(id, { ...own, expiresAt });
    return { ...own, expiresAt };
  } catch (error) {
    if (error instanceof AlreadyPaid) return error.result;
    throw error;
  }
}

/** Runs directly before the signature, so that the search is as fresh as it can be. */
async function prepareOnce(from: string, request: PaymentRequest, asset: IssuedAsset, id: string) {
  const ledger = await newestLedger().catch(() => {
    throw notChecked();
  });
  const closedAt = Date.parse(ledger.closed_at) / 1000;
  const checked = checkRequest(request, asset, closedAt);
  // Another way of writing the same request would get another memo and could be paid twice.
  if (requestHash(checked) !== id)
    throw new Error("This payment request is damaged. Ask for a new one.");
  const found = await searchPayments(checked);
  if (found.state === "unchecked") throw notChecked();
  if (found.state === "paid")
    throw new AlreadyPaid({
      hash: found.hash,
      state: "confirmed",
      alreadyPaid: true,
      paidBy: found.paidBy,
    });
  const { recipient: to, amount, expiresAt: latest } = checked;
  return preparePayment({ from, to, amount, asset, memo: id, latest }, ledger);
}

/** The earlier payment of this program, unless it is certain that it can no longer run. */
async function lookUpOpen(id: string): Promise<PaymentResult | undefined> {
  const earlier = open.get(id);
  if (!earlier) return undefined;
  const { state, fee } = await invocationStatus(earlier.hash, earlier.expiresAt).catch(
    () => earlier,
  );
  if (state === "pending") return earlier;
  open.delete(id);
  if (state === "failed") return undefined;
  return { ...earlier, state, fee, message: undefined, alreadyPaid: true };
}

/** Ends the preparation without a signature. */
class AlreadyPaid extends Error {
  readonly result: PaymentResult;

  constructor(result: PaymentResult) {
    super("This request is already paid.");
    this.result = result;
  }
}

function notChecked(): StellarError {
  return new StellarError(
    "NOT_CHECKED",
    "Could not check whether this request is already paid, so no payment was sent. Try again in a few minutes.",
  );
}
