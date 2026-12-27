import { parseEndpoints } from "./endpoints.ts";

export const network = Object.freeze({
  ...parseEndpoints({}),
  label: "Stellar Testnet",
  passphrase: "Test SDF Network ; September 2015",
  friendbotUrl: "https://friendbot.stellar.org",
  explorerUrl: "https://stellar.expert/explorer/testnet",
});
