import { type RefObject, useEffect, useRef } from "react";
import { followSwipes } from "./follow-swipes.ts";
import { type Direction, type Page, pageBeside, ROLE_NAMES } from "./route.ts";
import "./side-pages.css";

const SIDES: readonly Direction[] = ["back", "forward"];

type Props = { page: Page; main: RefObject<HTMLElement | null> };
/** The pages of the people lie side by side. Pushed aside, this one shows who is next to it. */
export function SidePages({ page, main }: Props) {
  const doors = useRef<HTMLDivElement>(null);
  const hasNeighbour = SIDES.some((side) => pageBeside(page, side));
  useEffect(() => (hasNeighbour ? followSwipes(main, doors) : undefined), [hasNeighbour, main]);
  return (
    <div ref={doors} key={page} className="doors" aria-hidden="true">
      {SIDES.map((side) => {
        const next = pageBeside(page, side);
        return (
          next && (
            <span key={side} className="door" data-side={side}>
              {ROLE_NAMES[next]}
            </span>
          )
        );
      })}
    </div>
  );
}
