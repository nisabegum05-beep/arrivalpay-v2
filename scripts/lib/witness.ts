import { listPeriod, type VisaList } from "@arrivalpay/core";
import { readSavedList } from "../replay/copy-list.ts";
import type { Deployment } from "./deployments.ts";
import { type Download, downloadFile } from "./list-file.ts";
import { loadVisaSource } from "./visa-sources.ts";

const ENOUGH_CHECKERS = 2;

/** The list that the lasting contract holds, as `npm run setup:testnet` saved it. */
export type SavedList = Deployment["list"];
/** What this computer saw. It becomes public, so it holds counts and hashes and never a row. */
export type WitnessRecord = {
  address: string;
  downloadedAt: string;
  fileSha256: string;
  root: string;
  listId: string;
  decisions: number;
  approved: number;
  refused: number;
  confirmations: number;
};

/**
 * Downloads the published list again and compares it with the one that the checkers confirmed.
 * `confirmationsOf` asks the contract, and only for the id of the list.
 */
export async function witness(
  saved: SavedList,
  confirmationsOf: (listId: string) => Promise<number>,
  { download = fetch, now = new Date() }: { download?: Download; now?: Date } = {},
): Promise<WitnessRecord> {
  const file = await officialFile(saved.file, download);
  const period = listPeriod(saved.firstDay, saved.lastDay);
  const list = await readSavedList(loadVisaSource(saved.office), file, period, saved);
  if (list.id !== saved.id)
    throw new Error("The list has another list id than the one that was confirmed.");
  const confirmations = await confirmationsOf(list.id);
  if (confirmations < ENOUGH_CHECKERS)
    throw new Error(`Only ${confirmations} of 3 checkers confirmed this list in the contract.`);
  return record(saved.file, now, list, confirmations);
}

/** A missing file must not look like a changed one, also when the site answers with a web page. */
async function officialFile(address: string, download: Download): Promise<Uint8Array> {
  if (!address.startsWith("https://"))
    throw new Error("The address of the official file must start with https://.");
  const stopped = (reason: string) =>
    new Error(`The official file could not be downloaded (${reason}): ${address}`);
  const file = await downloadFile(address, download).catch((error: unknown) => {
    throw stopped((error as Error).message);
  });
  if (new TextDecoder().decode(file).trimStart().startsWith("<"))
    throw stopped("the answer is a web page");
  return file;
}

function record(
  address: string,
  now: Date,
  { id, data, rows, approved, refused }: VisaList,
  confirmations: number,
): WitnessRecord {
  return {
    address,
    downloadedAt: now.toISOString(),
    fileSha256: data.fileSha256,
    root: data.root,
    listId: id,
    decisions: rows.length,
    approved,
    refused,
    confirmations,
  };
}

export function describeWitness(seen: WitnessRecord): string {
  return `Address        ${seen.address}
Downloaded     ${seen.downloadedAt}
File hash      ${seen.fileSha256}
Root           ${seen.root}
List id        ${seen.listId}
Decisions      ${seen.decisions} (${seen.approved} approved, ${seen.refused} refused)
Confirmations  ${seen.confirmations} of 3 checkers, read from the contract`;
}
