import { useState } from "react";
import { MoneyJar } from "../drawings/MoneyJar.tsx";
import { jarFace } from "./agency-numbers.ts";

type Props = {
  /** What the agency keeps, or loses. */
  left: number;
  level: number;
};

/** The jar of the agency. Its face shows the result, and every touch brings another face. */
export function JarToTouch({ left, level }: Props) {
  const [touched, setTouched] = useState({ left, times: 0 });
  // A new result starts with its own face again.
  const times = touched.left === left ? touched.times : 0;
  return (
    <button
      type="button"
      className="jar-to-touch"
      aria-label="Touch the jar"
      onClick={() => setTouched({ left, times: times + 1 })}
    >
      <span key={times} className={times > 0 ? "giggles" : undefined}>
        <MoneyJar mood={jarFace(left, times)} level={level} />
      </span>
    </button>
  );
}
