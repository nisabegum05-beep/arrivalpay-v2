import { type Role, signerOf, type TestWorld } from "@arrivalpay/test-world";
import type { Signer } from "@arrivalpay/stellar";

/** Everyone who signs something in the demo. The keys of the others are not kept. */
const PEOPLE = ["family", "agent", "school", "checker 1", "checker 2", "checker 3"] as const;
export type Person = Extract<Role, (typeof PEOPLE)[number]>;
export type Checker = Extract<Person, `checker ${number}`>;

export function secretsOf({ keys }: TestWorld): Record<Person, string> {
  return Object.fromEntries(PEOPLE.map((who) => [who, keys[who].secret()])) as Record<
    Person,
    string
  >;
}

export function signersOf(secrets: Record<string, string>): Record<Person, Signer> {
  return Object.fromEntries(PEOPLE.map((who) => [who, signerOf(secrets[who] ?? "")])) as Record<
    Person,
    Signer
  >;
}
