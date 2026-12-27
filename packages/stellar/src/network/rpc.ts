import { rpc } from "@stellar/stellar-sdk";
import { network } from "./testnet.ts";

export const sorobanServer = new rpc.Server(network.rpcUrl, {
  allowHttp: false,
});
