const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** A moment on the chain as a day, such as "24 Oct 2027". The chain counts in UTC. */
export function dayOf(seconds: number): string {
  return day.format(seconds * 1000);
}
