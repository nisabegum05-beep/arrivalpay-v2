import { rpc } from "@stellar/stellar-sdk";
import { askAgain } from "./ask-again.ts";
import { network } from "./testnet.ts";

/** A server that stays silent must not hold up a caller forever. */
const TIMEOUT_MS = 15_000;
/** Simulating, sending and looking for a transaction are not here: each has its own way to go on. */
const QUESTIONS = ["getLatestLedger", "getLedgerEntries", "getNetwork"];

export const sorobanServer = new rpc.Server(network.rpcUrl, {
  allowHttp: false,
  timeout: TIMEOUT_MS,
});
askAgain(sorobanServer.httpClient, ({ data }) =>
  QUESTIONS.includes((data as { method?: string } | undefined)?.method ?? ""),
);
