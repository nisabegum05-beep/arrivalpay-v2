import { readConfirmations } from "@arrivalpay/stellar";
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { readDeployment } from "./lib/deployments.ts";
import { describeWitness, witness } from "./lib/witness.ts";

function readOptions(): { record?: string } {
  try {
    return parseArgs({ options: { record: { type: "string" } } }).values;
  } catch {
    throw new Error("Usage: npm run list:witness [-- --record <path>]");
  }
}

// Downloads the official list that the lasting contract holds and compares it with what the checkers
// confirmed. No row is shown, stored or sent.
try {
  const { record } = readOptions();
  const { contract, list } = readDeployment();
  const seen = await witness(list, (listId) => readConfirmations(contract, listId));
  console.log(describeWitness(seen));
  if (record) writeFileSync(record, `${JSON.stringify(seen, null, 2)}\n`);
  console.log("\nRESULT: this is the list that the checkers confirmed.");
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
