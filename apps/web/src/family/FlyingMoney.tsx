import { type RefObject, useEffect, useRef } from "react";
import { isCalm } from "../ui/calm.ts";
import { PaperPlane } from "../ui/PaperPlane.tsx";
import { flight } from "./flight.ts";

const FLIGHT_MS = 900;

type Place = RefObject<HTMLElement | null>;
type Props = { from: Place; to: Place; isOnItsWay: boolean };

/** Flies once from the ready money to the family. Only shown after the money has really moved. */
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

/** On a phone the ready money can be below the edge. Then the plane comes from there. */
function middleOf(element: HTMLElement): [x: number, y: number] {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, Math.min(top + height / 2, innerHeight)];
}
