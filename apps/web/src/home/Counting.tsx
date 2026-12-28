import { type CSSProperties, useRef } from "react";
import { useSeen } from "./use-seen.ts";
import "./counting.css";

type Props = {
  children: string;
  /** What stands still before the part that counts, such as "25." of 25.25. */
  fixed?: string;
};

/** Counts up from zero as soon as it is seen. It takes its time, however fast the page is scrolled. */
export function Counting({ children: text, fixed = "" }: Props) {
  const number = useRef<HTMLSpanElement>(null);
  const isSeen = useSeen(number);
  const to = Number(text.slice(fixed.length));
  return (
    <span
      className="counting"
      data-fixed={fixed}
      style={{ "--to": to } as CSSProperties}
      data-seen={isSeen}
      ref={number}
    >
      <span>{text}</span>
    </span>
  );
}
