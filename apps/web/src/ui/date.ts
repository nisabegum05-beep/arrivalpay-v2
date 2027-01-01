const SECONDS_IN_A_DAY = 86_400;
/** The chain counts in UTC. */
const timeZone = "UTC";
const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone,
});
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
const exactTime = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium", timeZone });

/** A moment on the chain as a day, such as "24 Oct 2027". */
export function dayOf(seconds: number): string {
  return day.format(seconds * 1000);
}

/** The same with the time, for limits that are shorter than a day. */
export function momentOf(seconds: number): string {
  return `${dayOf(seconds)}, ${time.format(seconds * 1000)} UTC`;
}

/** To the second, for what the ledger has written down. */
export function exactMomentOf(seconds: number): string {
  return `${dayOf(seconds)}, ${exactTime.format(seconds * 1000)} UTC`;
}

/** "7 days", or "15 seconds" where the time limits are short. */
export function lengthOf(seconds: number): string {
  const [count, unit] =
    seconds < SECONDS_IN_A_DAY ? [seconds, "second"] : [seconds / SECONDS_IN_A_DAY, "day"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}
