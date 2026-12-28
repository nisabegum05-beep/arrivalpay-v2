import type { CardText } from "./cards.ts";
import "./stamp.css";

type Props = { result: CardText["result"] };

/** A passport stamp. The two results differ in word and shape, not only in colour. */
export function Stamp({ result }: Props) {
  return (
    <svg className={`stamp ${result.toLowerCase()}`} viewBox="0 0 220 104" role="img">
      <title>{result}</title>
      {result === "Refused" ? (
        <>
          <rect x="8" y="16" width="204" height="72" rx="7" strokeWidth="7" />
          <rect x="18" y="26" width="184" height="52" rx="3" strokeWidth="2.5" />
        </>
      ) : (
        <>
          <ellipse cx="110" cy="52" rx="103" ry="45" strokeWidth="7" />
          <ellipse cx="110" cy="52" rx="92" ry="35" strokeWidth="2.5" />
        </>
      )}
      <text x="110" y="64" textAnchor="middle">
        {result.toUpperCase()}
      </text>
    </svg>
  );
}
