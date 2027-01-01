import type { Pose } from "../../drawings/Mouse.tsx";
import { exactMomentOf } from "../../ui/date.ts";

/** What Stellar says about one transaction of the page. Without an answer it is `unknown`. */
export type Result = {
  state: "true" | "false" | "unknown";
  /** The time of the ledger. */
  at?: string;
  amount?: string;
  asset?: string;
};

const STATES: Record<Result["state"], string> = {
  true: "Correct",
  false: "Does not match",
  unknown: "Stellar did not answer",
};
const MS_IN_A_SECOND = 1_000;

export function lineOf({ state, at, amount, asset }: Result): string {
  const money = asset === "TESTUSD" ? `${amount} test dollars` : `${amount} ${asset}`;
  return [
    STATES[state],
    state === "true" && amount && money,
    at && exactMomentOf(Date.parse(at) / MS_IN_A_SECOND).replaceAll(" ", "\u00a0"),
  ]
    .filter(Boolean)
    .join(" · ");
}

export function endOf(results: readonly Result[]): string {
  const count = (state: Result["state"]) => results.filter((each) => each.state === state).length;
  const [wrong, unknown, all] = [count("false"), count("unknown"), results.length];
  if (wrong > 0) return `${wrong} of ${all} ${wrong === 1 ? "does" : "do"} not match.`;
  if (unknown > 0)
    return `Stellar did not answer about ${unknown} of ${all}. Try again in a minute.`;
  return `All ${all} transactions match.`;
}

/** The mouse next to the button. It is glad only when Stellar has confirmed everything. */
export function poseOf(results: readonly Result[], isAsking: boolean): Pose {
  if (isAsking) return "running";
  if (results.length === 0) return "ok";
  return results.every(({ state }) => state === "true") ? "thumbs-up" : "worried";
}
