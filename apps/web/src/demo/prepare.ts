import { createRequest, type IssuedAsset, parseAmount } from "@arrivalpay/core";
import {
  type AccountSnapshot,
  type CallResult,
  loadAccount,
  payRequest,
  prepareTrustline,
  readReserve,
  readSchool,
  type RefundClient,
  SigningSession,
} from "@arrivalpay/stellar";
import { confirmed, fundAccount, signerOf } from "@arrivalpay/test-world";
import { xlmOf } from "../wallet/xlm-of.ts";
import { SentenceError } from "./action.ts";
import { pause } from "./earlier.ts";
import type { Example } from "./examples.ts";
import type { Kept } from "./kept.ts";
import type { Person } from "./people.ts";
import type { SetupStepId } from "./state.ts";
import type { SavedDemo } from "./storage.ts";
import { SCHOOL_LIMIT } from "./terms.ts";

const LOOK_AGAIN_MS = 1_500;
const MAX_LOOKS = 10;

export type Call = (client: RefundClient) => Promise<CallResult<unknown>>;
/** Sends one transaction of the setup. Throws its sentence when it did not succeed. */
export type Do = (step: SetupStepId, who: Person, call: Call) => Promise<void>;

/**
 * Everything that is needed before the first step. The wallet and the agency do not wait for each other.
 * What was done before a reload is not done again.
 */
export async function prepare(kept: Kept, example: Example, send: Do): Promise<void> {
  const both = [prepareWallet(kept.saved, example, send), prepareAgency(kept, example, send)];
  // Both come to an end first. A second try must not meet a transaction of the first one.
  await Promise.allSettled(both);
  await Promise.all(both);
}

/** The agency puts in the ready money and gives the school its limit. */
async function prepareAgency({ saved, signers }: Kept, { readyMoney }: Example, send: Do) {
  const { contract } = saved;
  const { address } = signers.school;
  const [reserve, school] = await Promise.all([
    readReserve(contract),
    readSchool(contract, address),
  ]);
  if (reserve === 0n) await send("deposit", "agent", (agency) => agency.deposit(readyMoney));
  if (school.limit === 0n)
    await send("limit", "agent", (agency) => agency.setLimit(address, SCHOOL_LIMIT));
}

/**
 * A wallet takes the place of the family. It needs room for the test dollar, and what the family starts
 * with.
 */
async function prepareWallet({ wallet, asset, secrets }: SavedDemo, example: Example, send: Do) {
  if (!wallet) return;
  const { familyStartsWith } = example;
  const account = await openedAccount(wallet, asset);
  if (account.assetAccess === "missing")
    await send("wallet", "family", ({ session }) =>
      session.send(() => prepareTrustline(wallet, asset)),
    );
  const needsMoney = familyStartsWith !== "0" && parseAmount(account.assetBalance ?? "0") === 0n;
  if (needsMoney) await giveStartMoney(wallet, asset, familyStartsWith, secrets.family!);
}

/** An account that is new on Testnet gets free test XLM. */
export async function openAccount(address: string): Promise<void> {
  if ((await xlmOf(address)) === null) await fundAccount(address);
}

async function openedAccount(address: string, asset: IssuedAsset): Promise<AccountSnapshot> {
  for (let look = 1; look <= MAX_LOOKS; look++) {
    const account = await loadAccount(address, asset);
    if (account) return account;
    await pause(LOOK_AGAIN_MS);
  }
  throw new SentenceError("Your account is not open on Testnet yet. Try again in a minute.");
}

/** From the test account that is the family when there is no wallet. */
async function giveStartMoney(to: string, asset: IssuedAsset, amount: string, from: string) {
  const terms = { recipient: to, recipientName: "The family", amount };
  const request = createRequest(
    { ...terms, kind: "family-support", description: "Test money to start with" },
    asset,
  );
  const session = new SigningSession(signerOf(from));
  confirmed("Giving your wallet its test money", await payRequest(session, request, asset));
}
