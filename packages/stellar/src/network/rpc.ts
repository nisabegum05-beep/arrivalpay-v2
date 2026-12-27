import { rpc } from "@stellar/stellar-sdk";
import { network } from "./testnet.ts";

/** A server that stays silent must not hold up a caller forever. */
const TIMEOUT_MS = 15_000;

export const sorobanServer = new rpc.Server(network.rpcUrl, {
  allowHttp: false,
  timeout: TIMEOUT_MS,
});
