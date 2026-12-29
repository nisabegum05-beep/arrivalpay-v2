import { transactionUrl } from "@arrivalpay/stellar";
import CLAIMS from "../config/evidence.json" with { type: "json" };
import { type Verdict, verifyAll } from "./lib/evidence.ts";

const MARKS: Record<Verdict["state"], string> = { true: "yes", false: "NO ", unknown: "?  " };

console.log("Asks Stellar about every transaction that the README links to. Nothing is sent.\n");
const { verdicts, sentence, exitCode } = await verifyAll(CLAIMS);
for (const { claim, state } of verdicts) {
  const amount = claim.amount ? `: ${claim.amount} ${claim.asset}` : "";
  console.log(`${MARKS[state]}  ${claim.what}${amount}\n     ${transactionUrl(claim.transaction)}`);
}
console.log(`\nRESULT: ${sentence}`);
process.exitCode = exitCode;
