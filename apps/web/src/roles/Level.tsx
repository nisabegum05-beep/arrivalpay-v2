import type { CSSProperties } from "react";
import "./level.css";

type Props = {
  /** Both in percent of the whole bar. `striped` is the part of `filled` that others can need. */
  filled: number;
  striped?: number;
};

export function Level({ filled, striped = 0 }: Props) {
  const parts = { "--filled": filled, "--striped": striped };
  return (
    <div className="level" style={parts as CSSProperties} aria-hidden="true">
      <i />
    </div>
  );
}
