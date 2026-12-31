import { Config, Horizon } from "@stellar/stellar-sdk";
import { askAgain } from "./ask-again.ts";
import { network } from "./testnet.ts";

Config.setTimeout(15_000);

export const horizon = new Horizon.Server(network.horizonUrl, {
  allowHttp: false,
});
askAgain(horizon.httpClient, ({ method }) => method?.toLowerCase() === "get");
