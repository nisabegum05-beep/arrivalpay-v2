import { StrKey } from "@stellar/stellar-sdk/base";
import { displayAmount } from "../amount/amount.ts";
import type { IssuedAsset } from "../amount/asset.ts";
import { labelledHash } from "../format/hashing.ts";
import { PAYMENT_KINDS, type PaymentKind } from "./kinds.ts";
import { checkTerms, type PaymentTerms } from "./terms.ts";

export type PaymentRequest = PaymentTerms & {
  version: 2;
  network: "testnet";
  asset: string;
  issuer: string;
  recipient: string;
  /** Unix seconds. */
  expiresAt: number;
  /** Random, so that two requests with the same terms are still two payments. */
  reference: string;
};

/** Everything a person must see before signing. */
export type PaymentPreview = {
  to: {
    address: string;
    /** Written by whoever made the request. Never show it as checked, and always with the address. */
    claimedName: string;
  };
  amount: string;
  asset: string;
  purpose: { kind: PaymentKind; label: string; description: string };
  expiresAt: number;
};

/**
 * The longest life of a request. The search for an earlier payment goes back exactly this far, so
 * a longer life would let a payment go unnoticed.
 */
export const MAX_REQUEST_SECONDS = 86_400;
const DEFAULT_SECONDS = 3600;
const REFERENCE_BYTES = 10;
const REFERENCE = /^[0-9a-f]{20}$/;
/** Longer than any request that passes the checks below. */
const MAX_LINK_TEXT = 2000;
const DAMAGED = "This payment link is damaged or incomplete. Ask for a new one.";

export function createRequest(
  { recipient, ...terms }: PaymentTerms & { recipient: string },
  asset: IssuedAsset,
  validForSeconds = DEFAULT_SECONDS,
): PaymentRequest {
  const bytes = crypto.getRandomValues(new Uint8Array(REFERENCE_BYTES));
  return checkRequest(
    {
      ...terms,
      version: 2,
      network: "testnet",
      asset: asset.code,
      issuer: asset.issuer,
      recipient,
      expiresAt: Math.floor(Date.now() / 1000) + validForSeconds,
      reference: Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""),
    },
    asset,
  );
}

/** `page` is the full address of the payment page, from the settings. */
export function requestLink(request: PaymentRequest, page: string): string {
  const url = new URL(page);
  url.hash = new URLSearchParams({ pay: JSON.stringify(request) }).toString();
  return url.href;
}

/** Reads and checks a link without asking the network. */
export function readRequest(link: string, page: string, asset: IssuedAsset): PaymentRequest {
  const expected = new URL(page);
  const url = URL.parse(link, expected.href);
  if (!url) throw new Error(DAMAGED);
  if (url.origin !== expected.origin || url.pathname !== expected.pathname)
    throw new Error("This link does not lead to the ArrivalPay payment page.");
  const text = new URLSearchParams(url.hash.slice(1)).get("pay");
  if (!text || text.length > MAX_LINK_TEXT) throw new Error(DAMAGED);
  return checkRequest(parseJson(text), asset);
}

/** Checks every field. `now` is in unix seconds; the clock of the network is the safer one. */
export function checkRequest(
  value: unknown,
  asset: IssuedAsset,
  now = Date.now() / 1000,
): PaymentRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(DAMAGED);
  const request = value as Partial<Record<keyof PaymentRequest, unknown>>;
  if (request.version !== 2)
    throw new Error("This request was made for another version of ArrivalPay. Ask for a new one.");
  if (request.network !== "testnet")
    throw new Error("This request is for another network. Only Stellar Testnet is supported.");
  if (request.asset !== asset.code || request.issuer !== asset.issuer)
    throw new Error(`This request asks for another asset than ${asset.code} of the known issuer.`);
  const { reference } = request;
  if (typeof reference !== "string" || !REFERENCE.test(reference)) throw new Error(DAMAGED);
  return {
    version: 2,
    network: "testnet",
    asset: asset.code,
    issuer: asset.issuer,
    recipient: checkRecipient(request.recipient),
    ...checkTerms(request),
    expiresAt: checkExpiry(request.expiresAt, now),
    reference,
  };
}

/**
 * Identifies a request and becomes the memo of its payment. An array in JSON keeps the fields
 * apart, whatever text they hold. A change here would hide payments that were already made.
 */
export function requestHash(request: PaymentRequest): string {
  const { version, network, asset, issuer, recipient, recipientName } = request;
  const { amount, kind, description, expiresAt, reference } = request;
  const payee = [version, network, asset, issuer, recipient, recipientName];
  const fields = [...payee, amount, kind, description, expiresAt, reference];
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  return labelledHash("arrivalpay/request/v2", bytes);
}

export function previewRequest(request: PaymentRequest): PaymentPreview {
  const { recipient, recipientName, amount, asset, kind, description, expiresAt } = request;
  return {
    to: { address: recipient, claimedName: recipientName },
    amount: displayAmount(amount),
    asset,
    purpose: { kind, label: PAYMENT_KINDS[kind], description },
    expiresAt,
  };
}

/** Only an ordinary account can be paid: any other address could lose the money. */
export function checkRecipient(address: unknown): string {
  if (typeof address !== "string") throw new Error(DAMAGED);
  if (address.startsWith("M"))
    throw new Error(
      "The recipient address starts with M and can belong to an exchange. Ask for one with G.",
    );
  if (address.startsWith("C"))
    throw new Error(
      "The recipient address starts with C, so it is a contract. Ask for one with G.",
    );
  if (!StrKey.isValidEd25519PublicKey(address))
    throw new Error("The recipient address is not valid. Ask for it again.");
  return address;
}

function checkExpiry(expiresAt: unknown, now: number): number {
  if (typeof expiresAt !== "number" || !Number.isSafeInteger(expiresAt)) throw new Error(DAMAGED);
  if (expiresAt <= now) throw new Error("This request has expired. Ask for a new one.");
  if (expiresAt > now + MAX_REQUEST_SECONDS)
    throw new Error("This request is valid for more than 24 hours, which is not allowed.");
  return expiresAt;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(DAMAGED);
  }
}
