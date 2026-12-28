import { useState } from "react";
import { PlaneToThrow } from "./PlaneToThrow.tsx";

/** What the refund changes. The plane stands for the money, so the second number is glad when it lands. */
export function ZeroTo25() {
  const [landings, setLandings] = useState(0);
  return (
    <p className="zero-to-25 card rise">
      <span className="numbers">
        0 <PlaneToThrow onLanding={() => setLandings((count) => count + 1)} />{" "}
        <span key={landings} className={landings > 0 ? "lands" : undefined}>
          25
        </span>
      </span>
      What the family has before and after one press of a button.
    </p>
  );
}
