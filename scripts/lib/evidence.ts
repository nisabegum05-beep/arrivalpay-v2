import { parseAmount } from "@arrivalpay/core";
import { horizon, httpStatus } from "@arrivalpay/stellar";

type Money = { amount: string; asset: string; issuer?: string };
/** A transaction that the README links to, and the money it should have moved, if any. */
export type Claim = { what: string; transaction: string } & Partial<Money>;
/** What Stellar has about a transaction. `undefined` means that there is no such transaction. */
type Found = { isSuccessful: boolean; moved: Money[] } | undefined;
type Look = (hash: string) => Promise<Found>;
export type Verdict = { claim: Claim; state: "true" | "false" | "unknown" };

const TRIES = 3;
const PAUSE_MS = 2_000;
const NOT_FOUND = 404;

/** Without an answer the state is `unknown`, which is never the same as true. */
export async function verify(claim: Claim, look: Look, pauseMs = PAUSE_MS): Promise<Verdict> {
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    try {
      return { claim, state: isShownBy(claim, await look(claim.transaction)) ? "true" : "false" };
    } catch {
      if (attempt < TRIES) await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }
  }
  return { claim, state: "unknown" };
}

function isShownBy({ amount, asset, issuer }: Claim, found: Found): boolean {
  if (!found?.isSuccessful) return false;
  if (amount === undefined) return true;
  return found.moved.some(
    (each) =>
      each.asset === asset &&
      parseAmount(each.amount) === parseAmount(amount) &&
      (issuer === undefined || each.issuer === issuer),
  );
}

export async function verifyAll(claims: Claim[], look: Look = onStellar, pauseMs = PAUSE_MS) {
  const verdicts = await Promise.all(claims.map((claim) => verify(claim, look, pauseMs)));
  const count = (state: Verdict["state"]) => verdicts.filter((each) => each.state === state).length;
  const [wrong, unknown, all] = [count("false"), count("unknown"), claims.length];
  const result = (exitCode: number, sentence: string) => ({ verdicts, exitCode, sentence });
  if (wrong > 0) {
    const verb = wrong === 1 ? "does" : "do";
    return result(1, `${wrong} of ${all} transactions ${verb} NOT match.`);
  }
  if (unknown > 0)
    return result(
      2,
      `Stellar did not answer about ${unknown} of ${all} transactions. Try again in a minute.`,
    );
  return result(0, `All ${all} transactions succeeded on Stellar, with the amounts above.`);
}

type Operation = Partial<
  Record<"type" | "amount" | "asset_type" | "asset_code" | "asset_issuer", string>
> & {
  asset_balance_changes?: Operation[];
};

/** Money that a contract moved is listed below its call. Payments and swaps hold it themselves. */
export function readTransaction(operations: Operation[]): Money[] {
  return operations
    .flatMap((each) => each.asset_balance_changes ?? [each])
    .filter(({ amount }) => amount !== undefined)
    .map(({ amount, asset_type, asset_code, asset_issuer }) => ({
      amount: amount!,
      asset: asset_type === "native" ? "XLM" : asset_code!,
      ...(asset_issuer && { issuer: asset_issuer }),
    }));
}

async function onStellar(hash: string): Promise<Found> {
  try {
    const [{ successful }, { records }] = await Promise.all([
      horizon.transactions().transaction(hash).call(),
      horizon.operations().forTransaction(hash).call(),
    ]);
    return { isSuccessful: successful, moved: readTransaction(records) };
  } catch (error) {
    if (httpStatus(error) === NOT_FOUND) return undefined;
    throw error;
  }
}
