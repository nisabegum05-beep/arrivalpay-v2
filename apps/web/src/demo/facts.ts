import { parseAmount, type RefundFile, resultFor, type VisaList } from "@arrivalpay/core";
import {
  type ContractTimes,
  readBalance,
  type PendingWithdrawal,
  readConfirmations,
  readPendingWithdrawal,
  readPromise,
  readReserve,
  readSchool,
  type RefundPromise,
  repayment,
} from "@arrivalpay/stellar";
import { madeUpList, periodAfter } from "@arrivalpay/test-world";
import { type FamilyFacts, familyState } from "../family/family-state.ts";
import type { StudentFacts } from "../student/student-state.ts";
import { shown } from "../ui/amount.ts";
import type { Example } from "./examples.ts";
import { networkTime } from "./network-time.ts";
import { newTermEnd } from "./new-file.ts";
import { type DemoState, paidLinks } from "./state.ts";
import { PROMISED } from "./terms.ts";

/** Those whose money is shown. */
const HOLDERS = ["family", "school", "agent", "student"] as const;
type Holder = (typeof HOLDERS)[number];

/** What the chain says about this demo at one moment. */
export type Facts = {
  promise: RefundPromise | null;
  /** What the family asks for, before the school has signed. */
  asked: Pick<RefundPromise, "family" | "amount" | "termEnd">;
  /** The list of the visa office. It is published right after the school signed. */
  list: VisaList | null;
  confirmations: number;
  reserve: bigint;
  school: { limit: bigint; openTotal: bigint };
  balances: Record<Holder, bigint>;
  /** Money that the agency has announced to take out. */
  withdrawal: PendingWithdrawal | null;
  times: ContractTimes;
  /** The time of the newest ledger. */
  now: number;
};
type Place = {
  contract: string;
  token: string;
  signers: Record<Holder, { address: string }>;
  example: Example;
  file: RefundFile | undefined;
};

export async function readFacts(place: Place): Promise<Facts> {
  const { contract, token, signers, example, file } = place;
  const [now, promise, reserve, school, withdrawal, ...held] = await Promise.all([
    networkTime(),
    file ? readPromise(contract, file) : null,
    readReserve(contract),
    readSchool(contract, signers.school.address),
    readPendingWithdrawal(contract),
    ...HOLDERS.map((who) => readBalance(token, signers[who].address)),
  ]);
  const list =
    promise && (await madeUpList(example.office, example.list, periodAfter(promise.signedAt)));
  const confirmations = list ? await readConfirmations(contract, list.id) : 0;
  const balances = Object.fromEntries(
    HOLDERS.map((who, index) => [who, held[index]!]),
  ) as Facts["balances"];
  const { times } = example;
  const asked = {
    family: signers.family.address,
    amount: PROMISED,
    termEnd: newTermEnd(example),
  };
  return { promise, asked, list, confirmations, reserve, school, balances, withdrawal, times, now };
}

/** Whether the server already knows everything that the setup has done. */
export function isPrepared({ reserve, school, balances }: Facts, example: Example): boolean {
  const start = parseAmount(example.familyStartsWith);
  return reserve > 0n && school.limit > 0n && balances.family >= start;
}

/** Whether something that a transaction can change is different. The time always is. */
export function haveChanged(before: Facts | undefined, after: Facts | undefined): boolean {
  return fingerprint(before) !== fingerprint(after);
}

function fingerprint(facts: Facts | undefined): string {
  if (!facts) return "";
  const { promise, confirmations, reserve, school, balances, withdrawal } = facts;
  const changing = [promise?.status, confirmations, reserve, school.limit, withdrawal?.announcedAt];
  return [...changing, ...Object.values(balances)].map(String).join();
}

export function familyFacts(facts: Facts, example: Example): FamilyFacts {
  return {
    promise: facts.promise,
    confirmations: facts.confirmations,
    decision: facts.list ? resultFor(facts.list, example.number) : "NotListed",
    reserve: facts.reserve,
    claimWindow: facts.times.claimWindow,
    lateGrace: facts.times.lateGrace,
    now: facts.now,
  };
}

/** What the school has to pay the agency at this moment. */
export function owedToAgency({ promise, times, now }: Facts): bigint {
  return promise?.status === "OwedToAgent" ? repayment(promise, times, now) : 0n;
}

export function studentFacts(state: DemoState): StudentFacts {
  const { balances } = state.facts!;
  return {
    family: familyState(familyFacts(state.facts!, state.example)),
    familyHas: shown(balances.family),
    studentHas: shown(balances.student),
    paid: paidLinks(state),
  };
}
