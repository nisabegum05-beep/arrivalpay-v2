import { useEffect, useState } from "react";

const SHOW_EVERY_MS = 1_000;
const ASK_EVERY_MS = 2_000;
const inSeconds = () => Math.floor(Date.now() / 1000);

/**
 * The time of this device, every second while something counts down. Whether the moment has passed is up
 * to the chain, so the demo reads its clock again and again until then.
 */
export function useClock(isCounting: boolean, demo: { readClock: () => Promise<void> }): number {
  const [now, setNow] = useState(inSeconds);
  useEffect(() => {
    if (!isCounting) return;
    const timers = [
      setInterval(() => setNow(inSeconds()), SHOW_EVERY_MS),
      setInterval(() => void demo.readClock(), ASK_EVERY_MS),
    ];
    return () => timers.forEach(clearInterval);
  }, [isCounting, demo]);
  return now;
}
