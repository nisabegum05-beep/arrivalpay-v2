import {
  createRequest,
  type IssuedAsset,
  MAX_REQUEST_SECONDS,
  parsePlaces,
  type PaymentRequest,
  type PaymentTerms,
  readRequest,
  requestHash,
  requestLink,
} from "@arrivalpay/core";
import firstDays from "../../../../config/first-days.json" with { type: "json" };
import { SentenceError } from "./action.ts";
import type { Payer, Payee } from "./people.ts";

export type PaymentId = "new-school" | "support" | "ticket" | "sim";
/** One link of the demo: who asks for the money, who pays it, and what it says. */
type Payment = { payer: Payer; payee: Payee; terms: PaymentTerms };

const { places } = parsePlaces(firstDays);
function seller(place: string, id: string): PaymentTerms {
  const found = places.find((p) => p.id === place)!.sellers.find((s) => s.id === id)!;
  const { name, kind, description, amount } = found;
  return { recipientName: name, kind, description, amount };
}

export const PAYMENTS: Record<PaymentId, Payment> = {
  "new-school": {
    payer: "family",
    payee: "new school",
    terms: seller("dublin", "new-school"),
  },
  support: {
    payer: "family",
    payee: "student",
    terms: {
      recipientName: "The student",
      kind: "family-support",
      description: "First weeks in the new city",
      amount: "15",
    },
  },
  ticket: { payer: "student", payee: "tram", terms: seller("prague", "tram") },
  sim: { payer: "student", payee: "phone shop", terms: seller("prague", "sim") },
};
export const PAYMENT_IDS = Object.keys(PAYMENTS) as PaymentId[];

/** The address of the payment page of this website. */
const ownPage = () => `${location.origin}/pay`;

/**
 * How long a link can be paid. Half of what is allowed: the network has its own clock, and by that
 * one a link that was just made with the longest life would last too long.
 */
const LINK_SECONDS = MAX_REQUEST_SECONDS / 2;

/** The link that the payee sends. */
export function newLink(
  id: PaymentId,
  address: string,
  asset: IssuedAsset,
  page = ownPage(),
): string {
  const terms = { ...PAYMENTS[id].terms, recipient: address };
  return requestLink(createRequest(terms, asset, LINK_SECONDS), page);
}

/** Reads a link of this demo. Throws a `SentenceError`. */
export function openLink(
  link: string,
  links: Partial<Record<PaymentId, string>>,
  asset: IssuedAsset,
  page = ownPage(),
): { id: PaymentId; request: PaymentRequest } {
  const request = checked(() => readRequest(link, page, asset));
  const id = PAYMENT_IDS.find((known) => {
    const own = links[known];
    return own && requestHash(readRequest(own, page, asset)) === requestHash(request);
  });
  if (!id)
    throw new SentenceError(
      "This link was not made in this demo. Open one from the student's page.",
    );
  return { id, request };
}

/** What is wrong with a request is always said in a sentence, and a request holds nothing private. */
function checked<Value>(read: () => Value): Value {
  try {
    return read();
  } catch (error) {
    throw new SentenceError((error as Error).message);
  }
}
