import { Horizon } from "@stellar/stellar-sdk";
import {
  hexToBytes32,
  MAX_REQUEST_SECONDS,
  parseAmount,
  type PaymentRequest,
  requestHash,
} from "@arrivalpay/core";
import { horizon } from "../network/horizon.ts";
import { newestLedger } from "../network/newest-ledger.ts";

/** `unchecked` means that the search was not finished. It never means that nothing was paid. */
export type PaymentSearch =
  { state: "paid"; hash: string; paidBy: string } | { state: "not-paid" } | { state: "unchecked" };

type Page = Awaited<ReturnType<ReturnType<typeof horizon.payments>["call"]>>;
type Received = Horizon.ServerApi.PaymentOperationRecord;

/** The most that Horizon gives at once. */
const PAGE_SIZE = 200;
const PAYMENT = Horizon.HorizonApi.OperationResponseType.payment;

/** Looks for the payment of a request, whoever sent it. */
export async function findPayment(request: PaymentRequest): Promise<PaymentSearch> {
  return newestLedger().then(
    () => searchPayments(request),
    () => ({ state: "unchecked" }),
  );
}

/** Horizon must have caught up with the network before, see `newestLedger`. */
export async function searchPayments(request: PaymentRequest): Promise<PaymentSearch> {
  return readPayments(request).catch(() => ({ state: "unchecked" }));
}

/**
 * Reads what the recipient received, newest first, back to the time before which the request
 * cannot have existed.
 */
async function readPayments(request: PaymentRequest): Promise<PaymentSearch> {
  const oldest = request.expiresAt - MAX_REQUEST_SECONDS;
  const memo = btoa(String.fromCharCode(...hexToBytes32(requestHash(request))));
  let page: Page = await horizon
    .payments()
    .forAccount(request.recipient)
    .join("transactions")
    .order("desc")
    .limit(PAGE_SIZE)
    .call();
  while (page.records.length > 0) {
    for (const record of page.records) {
      if (Date.parse(record.created_at) / 1000 < oldest) return { state: "not-paid" };
      if (record.type !== PAYMENT || !paysExactly(record, request)) continue;
      const transaction = await record.transaction();
      if (transaction.memo_type === "hash" && transaction.memo === memo)
        return { state: "paid", hash: record.transaction_hash, paidBy: record.from };
    }
    page = await page.next();
  }
  return { state: "not-paid" };
}

function paysExactly(record: Received, request: PaymentRequest): boolean {
  return (
    record.to === request.recipient &&
    record.asset_type !== "native" &&
    record.asset_code === request.asset &&
    record.asset_issuer === request.issuer &&
    parseAmount(record.amount) === parseAmount(request.amount)
  );
}
