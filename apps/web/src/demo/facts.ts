import { type RefundFile, resultFor, type VisaList } from "@arrivalpay/core";
import {
  type ContractTimes,
  readBalance,
  readConfirmations,
  readPromise,
  readReserve,
  readSchool,
  type RefundPromise,
} from "@arrivalpay/stellar";
import { madeUpList, periodAfter } from "@arrivalpay/test-world";
import type { FamilyFacts } from "../family/family-state.ts";
import type { Example } from "./examples.ts";

/** What the chain says about this demo at one moment. */
export type Facts = {
  promise: RefundPromise | null;
  /** The list of the visa office. It is published right after the school signed. */
  list: VisaList | null;
  confirmations: number;
  reserve: bigint;
  school: { limit: bigint; openTotal: bigint };
  balances: { family: bigint; school: bigint; agent: bigint };
  times: ContractTimes;
  now: number;
};
type Place = {
  contract: string;
  token: string;
  times: ContractTimes;
  addresses: Record<"family" | "school" | "agent", string>;
  example: Example;
  file: RefundFile | undefined;
};

export async function readFacts(place: Place): Promise<Facts> {
  const { contract, token, times, addresses, example, file } = place;
  const [promise, reserve, school, family, ofSchool, agent] = await Promise.all([
    file ? readPromise(contract, file) : null,
    readReserve(contract),
    readSchool(contract, addresses.school),
    readBalance(token, addresses.family),
    readBalance(token, addresses.school),
    readBalance(token, addresses.agent),
  ]);
  const list =
    promise && (await madeUpList(example.office, example.list, periodAfter(promise.signedAt)));
  const confirmations = list ? await readConfirmations(contract, list.id) : 0;
  const balances = { family, school: ofSchool, agent };
  const now = Math.floor(Date.now() / 1000);
  return { promise, list, confirmations, reserve, school, balances, times, now };
}

/** Whether something that a transaction can change is different. The time always is. */
export function haveChanged(before: Facts | undefined, after: Facts | undefined): boolean {
  return fingerprint(before) !== fingerprint(after);
}

function fingerprint(facts: Facts | undefined): string {
  if (!facts) return "";
  const { promise, confirmations, reserve, school, balances } = facts;
  return [promise?.status, confirmations, reserve, school.limit, balances.family, balances.school]
    .map(String)
    .join();
}

export function familyFacts(facts: Facts, example: Example): FamilyFacts {
  return {
    promise: facts.promise,
    confirmations: facts.confirmations,
    decision: facts.list ? resultFor(facts.list, example.number) : "NotListed",
    reserve: facts.reserve,
    claimWindow: facts.times.claimWindow,
    now: facts.now,
  };
}
