import { secondsBetween, type Verdict, verifyAll } from "@arrivalpay/stellar";
import { CLAIMS } from "./claims.ts";
import type { Result } from "./results.ts";

const SECOND_CHECK = "c8ab53ef49951df7569a0a3aaa5f05d20701ce06cab1ca17bbdb75aa203cba4a";
const REFUND = "25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7";

/** Brings the Stellar code with it, so it is loaded only when somebody asks. It only reads. */
export async function check(tell: (hash: string, result: Result) => void) {
  const verdicts = await verifyAll(CLAIMS, {
    tell: (verdict) => tell(verdict.claim.transaction, resultOf(verdict)),
  });
  const of = (hash: string) => verdicts.find(({ claim }) => claim.transaction === hash);
  return secondsBetween(of(SECOND_CHECK), of(REFUND));
}

function resultOf({ claim: { amount, asset }, state, at }: Verdict): Result {
  return { state, ...(at && { at }), ...(amount && { amount }), ...(asset && { asset }) };
}
