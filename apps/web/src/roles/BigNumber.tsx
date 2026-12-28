import type { RefObject } from "react";
import { Rolling } from "../ui/Rolling.tsx";
import "./money.css";

type Props = {
  value: string;
  note: string;
  /** Where money flies from or to. */
  place?: RefObject<HTMLElement | null>;
};

/** The number that matters most to this person. */
export function BigNumber({ value, note, place }: Props) {
  return (
    <p className="big-number">
      <strong ref={place}>
        <Rolling value={value} />
      </strong>
      <span className="soft">{note}</span>
    </p>
  );
}
