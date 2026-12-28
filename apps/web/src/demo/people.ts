import { type Role, signerOf, type TestWorld, type Visitor } from "@arrivalpay/test-world";
import type { Signer } from "@arrivalpay/stellar";
import { walletSigner } from "../wallet/varial.ts";

/** Everyone who signs something in the demo. The keys of the others are not kept. */
const PEOPLE = [
  "family",
  "agent",
  "school",
  "checker 1",
  "checker 2",
  "checker 3",
  "student",
] as const;
/** They only receive money, so their address is enough. */
const SELLERS = ["new school", "tram", "phone shop"] as const;

export type Person = Extract<Role | Visitor, (typeof PEOPLE)[number]>;
export type Checker = Extract<Person, `checker ${number}`>;
export type Payer = Extract<Person, "family" | "student">;
export type Seller = Extract<Visitor, (typeof SELLERS)[number]>;
export type Payee = Seller | "student";
/** `check` throws a sentence when this person could not sign now. */
export type Party = Signer & { check?: () => Promise<void> };
type Keys = TestWorld["keys"] & Record<Visitor, TestWorld["keys"][Role]>;

/** What has to be kept of everyone. */
export function peopleOf(keys: Keys) {
  return {
    secrets: byName(PEOPLE, (who) => keys[who].secret()),
    sellers: byName(SELLERS, (who) => keys[who].publicKey()),
  };
}

export function signersOf(secrets: Record<string, string>, wallet?: string): Record<Person, Party> {
  const parties: Record<Person, Party> = byName(PEOPLE, (who) => signerOf(secrets[who] ?? ""));
  return wallet ? { ...parties, family: walletSigner(wallet) } : parties;
}

function byName<Name extends string, Value>(
  names: readonly Name[],
  valueOf: (name: Name) => Value,
) {
  return Object.fromEntries(names.map((name) => [name, valueOf(name)])) as Record<Name, Value>;
}
