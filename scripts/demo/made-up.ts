import {
  createRefundFile,
  type ListRow,
  parseAmount,
  readVisaList,
  type RefundFile,
  type VisaList,
} from "@arrivalpay/core";
import { readPromise } from "@arrivalpay/stellar";
import { loadVisaSource } from "../lib/visa-sources.ts";
import type { Story } from "./story.ts";
import type { World } from "./world.ts";

const DAY = 86_400;
const LIST_SECONDS = 8;

export const PROMISED = parseAmount("25");
export const now = () => Math.floor(Date.now() / 1000);

/** The made-up applications of the demo. No real number is ever used in a promise. */
export const APPLICATIONS = {
  "test-ie": { refused: "00000042", approved: "00000017", other: "00001234" },
  "test-cz": {
    refused: "LOSA000000000042",
    approved: "LOSA000000000017",
    other: "LOSA000000001234",
  },
} as const;
export type Office = keyof typeof APPLICATIONS;

export function refundFile(world: World, office: Office, number: string, days = 300): RefundFile {
  return createRefundFile(loadVisaSource(office), {
    contract: world.contract,
    school: world.address("school"),
    family: world.address("family"),
    amount: PROMISED,
    number,
    termEnd: now() + days * DAY,
  });
}

/** A made-up list whose days start at `start`, read the same way as a published file. */
export function publish(office: Office, start: number, end: number): Promise<VisaList> {
  const { refused, approved, other } = APPLICATIONS[office];
  const text = `${refused} Refused\n${approved} Approved\n${other} Approved`;
  return readVisaList(loadVisaSource(office), new TextEncoder().encode(text), { start, end });
}

/** The list only counts if it starts after the second in which the school signed. */
export async function publishAfter(file: RefundFile): Promise<VisaList> {
  const promise = await readPromise(file.contract, file);
  if (!promise) throw new Error("The promise is not in the contract.");
  const start = promise.signedAt + 1;
  return publish(file.office as Office, start, start + LIST_SECONDS);
}

export async function confirmTwice(
  story: Story,
  world: World,
  list: VisaList,
  what = "the new list",
): Promise<void> {
  for (const checker of ["checker 1", "checker 2"] as const)
    await story.sent(
      checker,
      `${checker} confirms ${what}`,
      world.client(checker).confirmList(list.data),
    );
}

/** The same confirmed list, but with one row changed or added by somebody who wants to cheat. */
export function withRow(list: VisaList, row: ListRow): VisaList {
  return { ...list, rows: [...list.rows.filter(({ number }) => number !== row.number), row] };
}
