import { readFile } from "node:fs/promises";

const DOWNLOAD_TIMEOUT_MS = 30_000;
/** The longest pause that a known site asks for in its robots.txt. */
const PAUSE_MS = 20_000;

export type Download = (address: string, options: RequestInit) => Promise<Response>;

/** Reads a published list from a path or an https address. A download stays in memory. */
export async function loadListFile(place: string, download: Download = fetch): Promise<Uint8Array> {
  if (place.startsWith("https://")) {
    try {
      return await downloadFile(place, download);
    } catch (error) {
      throw new Error(
        `The list could not be downloaded (${(error as Error).message}). Download it in a browser and use --file <path>.`,
        { cause: error },
      );
    }
  }
  if (/^[a-z]+:\/\//i.test(place)) throw new Error("A web address must start with https://.");
  try {
    return Uint8Array.from(await readFile(place));
  } catch {
    throw new Error("The list file could not be opened. Check the path after --file.");
  }
}

/** Reads the pages of one list, one after the other and slowly, so that the site is not burdened. */
export async function loadListFiles(
  places: readonly string[],
  download: Download = fetch,
  pauseMs = PAUSE_MS,
): Promise<Uint8Array[]> {
  const files: Uint8Array[] = [];
  for (const place of places) {
    if (files.length > 0 && place.startsWith("https://"))
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    files.push(await loadListFile(place, download));
  }
  return files;
}

/** The file at an address, in memory. If it does not arrive, the message is only the reason. */
export async function downloadFile(address: string, download: Download): Promise<Uint8Array> {
  let reason = "no answer from the server";
  try {
    const response = await download(address, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
    reason = `HTTP ${response.status}`;
  } catch {
    // The reason above already covers a failed connection and a timeout.
  }
  throw new Error(reason);
}
