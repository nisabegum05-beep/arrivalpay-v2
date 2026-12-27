import { readFile } from "node:fs/promises";

const DOWNLOAD_TIMEOUT_MS = 30_000;

type Download = (address: string, options: RequestInit) => Promise<Response>;

/** Reads a published list from a path or an https address. A download stays in memory. */
export async function loadListFile(place: string, download: Download = fetch): Promise<Uint8Array> {
  if (place.startsWith("https://")) return await downloaded(place, download);
  if (/^[a-z]+:\/\//i.test(place)) throw new Error("A web address must start with https://.");
  try {
    return Uint8Array.from(await readFile(place));
  } catch {
    throw new Error("The list file could not be opened. Check the path after --file.");
  }
}

async function downloaded(address: string, download: Download): Promise<Uint8Array> {
  let reason = "no answer from the server";
  try {
    const response = await download(address, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
    reason = `HTTP ${response.status}`;
  } catch {
    // The reason above already covers a failed connection and a timeout.
  }
  throw new Error(
    `The list could not be downloaded (${reason}). Download it in a browser and use --file <path>.`,
  );
}
