import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { codeKey, storedUntil } from "@arrivalpay/stellar";

const FILE = resolve(import.meta.dirname, "../../config/deployments.testnet.json");
const HOW_TO_SET_UP =
  'Run "stellar contract build --locked" and then "npm run setup:testnet". README.md lists the tools.';

/** What `npm run setup:testnet` left on Testnet. It holds public values only. */
export type Deployment = {
  network: "testnet";
  wasmHash: string;
  contract: string;
  token: string;
  agent: string;
  /** A real list that two checkers confirmed. It is only checked and moves no money. */
  list: {
    office: string;
    file: string;
    firstDay: string;
    lastDay: string;
    fileSha256: string;
    root: string;
    id: string;
  };
};

export function readDeployment(): Deployment {
  try {
    return JSON.parse(readFileSync(FILE, "utf8")) as Deployment;
  } catch {
    throw new Error(`config/deployments.testnet.json is missing or damaged. ${HOW_TO_SET_UP}`);
  }
}

export function writeDeployment(deployment: Deployment): void {
  writeFileSync(FILE, `${JSON.stringify(deployment, null, 2)}\n`);
}

/** Testnet is reset from time to time, and code that nobody renews is archived. */
export async function assertCodeOnTestnet(wasmHash: string): Promise<void> {
  if ((await storedUntil(codeKey(wasmHash))) === null)
    throw new Error(`The contract code is not on Testnet, or it was archived. ${HOW_TO_SET_UP}`);
}
