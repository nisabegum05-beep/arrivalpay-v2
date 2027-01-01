import { type Claim, type Verdict, verifyAll } from "@arrivalpay/stellar";

type Options = Parameters<typeof verifyAll>[1];

/** The end of `npm run verify:evidence`. What has no answer is not proven. */
export async function reportOn(claims: readonly Claim[], options?: Options) {
  const verdicts = await verifyAll(claims, options);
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
