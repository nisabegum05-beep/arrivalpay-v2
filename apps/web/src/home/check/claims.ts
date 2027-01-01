import type { Claim } from "@arrivalpay/stellar";
import EVIDENCE from "../../../../../config/evidence.json" with { type: "json" };
import SITE_EVIDENCE from "../../../../../config/site-evidence.json" with { type: "json" };
import { TRANSACTIONS } from "../proofs.ts";

const known = new Map<string, Claim>(
  [...EVIDENCE, ...SITE_EVIDENCE].map((claim) => [claim.transaction, claim]),
);

/** What we say about each transaction of the page. claims.test.ts finds one that is missing. */
export const CLAIMS = TRANSACTIONS.flatMap((hash) => known.get(hash) ?? []);
