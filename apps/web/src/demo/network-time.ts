import { sorobanServer } from "@arrivalpay/stellar";
import { SentenceError } from "./action.ts";

/** No transaction has this hash. The answer tells the time all the same, and it is small. */
const NO_TRANSACTION = "0".repeat(64);

/**
 * The clock that the contract goes by, in Unix seconds: the time of the newest ledger. It is some seconds
 * behind this device. Asking for the ledger itself would download all of it.
 */
export async function networkTime(): Promise<number> {
  const { latestLedgerCloseTime } = await sorobanServer.getTransaction(NO_TRANSACTION);
  // The server sends it as text, whatever the types say.
  const time = Number(latestLedgerCloseTime);
  if (!Number.isSafeInteger(time) || time <= 0)
    throw new SentenceError("The time of the network could not be read. Try again.");
  return time;
}
