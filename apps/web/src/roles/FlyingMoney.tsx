import { type RefObject, useEffect, useRef } from "react";
import type { RolePage } from "../app/route.ts";
import { isCalm } from "../ui/calm.ts";
import { PaperPlane } from "../ui/PaperPlane.tsx";
import { flight } from "./flight.ts";
import "./flying-money.css";

const FLIGHT_MS = 900;

type Place = RefObject<HTMLElement | null>;
type Props = { from: Place; to: Place; isOnItsWay: boolean };

/** The name of this person in the bar at the top, for money that leaves the page. */
export const tabOf = (role: RolePage): Place => ({
  get current() {
    return document.querySelector<HTMLElement>(`[data-role="${role}"]`);
  },
});

/** Flies once from one place to another. Only shown after the money has really moved. */
export function FlyingMoney({ from, to, isOnItsWay }: Props) {
  const plane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOnItsWay || !from.current || !to.current || isCalm()) return;
    const frames = flight(middleOf(from.current), middleOf(to.current));
    plane.current?.animate(frames, { duration: FLIGHT_MS, easing: "cubic-bezier(.45,.05,.4,1)" });
  }, [isOnItsWay, from, to]);
  return (
    <div className="flying-money" ref={plane} aria-hidden="true">
      <PaperPlane />
    </div>
  );
}

/** On a phone a place can be below the edge. Then the plane comes from there. */
function middleOf(element: HTMLElement): [x: number, y: number] {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, Math.min(top + height / 2, innerHeight)];
}
