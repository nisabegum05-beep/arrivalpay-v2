import type { CSSProperties } from "react";
import "./rolling.css";

const DIGITS = "0\n1\n2\n3\n4\n5\n6\n7\n8\n9";

/** A number whose digits roll to their new value, like the counter of a petrol pump. */
export function Rolling({ value }: { value: string }) {
  const fromTheRight = [...value].reverse();
  return (
    <span className="rolling">
      <span className="visually-hidden">{value}</span>
      <span aria-hidden="true">
        {fromTheRight
          // The key counts from the right, so that the ones stay the ones when 100 becomes 75.
          .map((character, index) =>
            /\d/.test(character) ? (
              <span key={index} className="digit">
                <span style={{ "--digit": character } as CSSProperties}>{DIGITS}</span>
              </span>
            ) : (
              <span key={index}>{character}</span>
            ),
          )
          .reverse()}
      </span>
    </span>
  );
}
