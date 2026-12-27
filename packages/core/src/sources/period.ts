const DAY_SECONDS = 86_400;

/** The time from the first to the last day of a list, both included, in UTC. */
export function listPeriod(firstDay: string, lastDay: string): { start: number; end: number } {
  const start = dayStart(firstDay);
  const last = dayStart(lastDay);
  if (last < start) throw new Error("The last day of the list is before its first day.");
  return { start, end: last + DAY_SECONDS };
}

function dayStart(day: string): number {
  const time = new Date(`${day}T00:00:00Z`);
  // Date turns 30 February into 2 March, so the day must come back unchanged.
  if (Number.isNaN(time.getTime()) || time.toISOString().slice(0, 10) !== day)
    throw new Error("A day must exist and be written as YYYY-MM-DD.");
  return time.getTime() / 1000;
}
