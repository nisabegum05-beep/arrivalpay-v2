import type { Horizon } from "@stellar/stellar-sdk";
import { safeError, StellarError } from "../errors/stellar-error.ts";
import { horizon } from "./horizon.ts";
import { sorobanServer } from "./rpc.ts";
import { sleep } from "./sleep.ts";

const MAX_LOOKS = 15;
const LOOK_AGAIN_MS = 1_000;

/**
 * Waits until Horizon has read everything that was on the chain at the time of this call. Results
 * come from another server, so a transaction that was just confirmed can still be missing there.
 */
export async function newestLedger(): Promise<Horizon.ServerApi.LedgerRecord> {
  return waitForHorizon().catch((error: unknown) => {
    throw safeError(error);
  });
}

async function waitForHorizon(): Promise<Horizon.ServerApi.LedgerRecord> {
  const { sequence } = await sorobanServer.getLatestLedger();
  for (let look = 1; look <= MAX_LOOKS; look++) {
    const { records } = await horizon.ledgers().order("desc").limit(1).call();
    const [newest] = records;
    if (newest && newest.sequence >= sequence) return newest;
    await sleep(LOOK_AGAIN_MS);
  }
  throw new StellarError("NETWORK", "The history server is behind the network. Try again later.");
}
