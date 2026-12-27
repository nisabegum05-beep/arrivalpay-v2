import { checkTerms, type PaymentTerms } from "./terms.ts";

/** What a seller asks for. Its account is not in the settings: the seller puts it in the request. */
export type Seller = Omit<PaymentTerms, "recipientName"> & { id: string; name: string };
export type Place = { id: string; name: string; sellers: Seller[] };
export type FirstDaysSettings = {
  /** The page that opens payment links. */
  paymentPage: string;
  places: Place[];
};

/** Reads the settings of the first payments. A new place or seller is only a new entry there. */
export function parsePlaces(value: unknown): FirstDaysSettings {
  const { paymentPage, places } = value as { paymentPage?: unknown; places?: unknown };
  if (typeof paymentPage !== "string" || URL.parse(paymentPage)?.protocol !== "https:")
    throw new Error("The settings need a paymentPage that starts with https://.");
  return { paymentPage, places: entries(places, "places", "The settings").map(parsePlace) };
}

function parsePlace({ id, name, sellers }: Entry): Place {
  const where = `The place "${id}"`;
  return {
    id,
    name,
    sellers: entries(sellers, "sellers", where).map((seller) => parseSeller(seller, where)),
  };
}

function parseSeller({ id, name, ...terms }: Entry, where: string): Seller {
  try {
    const { amount, kind, description } = checkTerms({ ...terms, recipientName: name });
    return { id, name, amount, kind, description };
  } catch (error) {
    throw new Error(`${where}, seller "${id}": ${(error as Error).message}`, { cause: error });
  }
}

type Entry = Record<string, unknown> & { id: string; name: string };

function entries(value: unknown, what: string, where: string): Entry[] {
  if (!Array.isArray(value) || !value.length) throw new Error(`${where} needs a list of ${what}.`);
  const seen = new Set<string>();
  return (value as Partial<Entry>[]).map(({ id, name, ...rest }) => {
    if (typeof id !== "string" || typeof name !== "string")
      throw new Error(`${where}: every entry in ${what} needs an id and a name.`);
    if (seen.has(id)) throw new Error(`${where} names "${id}" twice in ${what}.`);
    seen.add(id);
    return { ...rest, id, name };
  });
}
