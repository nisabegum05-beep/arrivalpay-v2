import { useState } from "react";
import { lengthOf } from "../../ui/date.ts";
import { TRANSACTIONS } from "../proofs.ts";
import { endOf, poseOf, type Result } from "./results.ts";

type End = { sentence: string; time?: string };
const NO_ANSWER: Result = { state: "unknown" };

/** Asks Stellar about every transaction of the page. What has no answer is never shown as correct. */
export function useStellarCheck() {
  const [results, setResults] = useState<ReadonlyMap<string, Result>>(new Map());
  const [isAsking, setIsAsking] = useState(false);
  const [end, setEnd] = useState<End>();

  async function start() {
    const answers = new Map<string, Result>();
    const show = (hash: string, result: Result) => {
      answers.set(hash, result);
      setResults(new Map(answers));
    };
    setResults(answers);
    setEnd(undefined);
    setIsAsking(true);
    // Also the code of the check comes over the network, and can stay away.
    const seconds = await import("./check.ts")
      .then(({ check }) => check(show))
      .catch(() => undefined);
    for (const hash of TRANSACTIONS) if (!answers.has(hash)) show(hash, NO_ANSWER);
    setEnd({
      sentence: endOf([...answers.values()]),
      ...(seconds !== undefined && {
        time: `From the second check to the refund: ${lengthOf(seconds)}, by the ledger's clock.`,
      }),
    });
    setIsAsking(false);
  }
  return { results, isAsking, end, pose: poseOf([...results.values()], isAsking), start };
}
