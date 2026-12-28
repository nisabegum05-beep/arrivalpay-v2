import { Stamp } from "../examples/Stamp.tsx";
import "./pass.css";

/** A round corner on every side, and two half circles where the stub is torn off. */
const PAPER =
  "M18 4H396C396 17 404 24 414 24C424 24 432 17 432 4H542Q556 4 556 18V206Q556 220 542 220H432C432 207 424 200 414 200C404 200 396 207 396 220H18Q4 220 4 206V18Q4 4 18 4Z";
const HEAD = "M6 52V18Q6 6 18 6H394C395 18 403 26 414 26V52Z";
const SIGNATURE =
  "M456 154C470 96 490 82 486 118C483 150 474 164 488 138C496 124 500 128 502 142C504 152 512 130 516 132C520 134 520 148 536 128";

type Props = { isSigned: boolean; isRefused: boolean };

/** The school's promise in the picture of the story: a boarding pass that gets signed and stamped. */
export function Pass({ isSigned, isRefused }: Props) {
  return (
    <div className="pass" data-signed={isSigned}>
      <svg viewBox="0 0 560 224">
        <path className="paper" d={PAPER} />
        <path className="head" d={HEAD} />
        <text className="head-text" x="26" y="38">
          The school's promise
        </text>
        <text className="amount" x="22" y="146">
          25
        </text>
        <text className="what" x="158" y="100">
          back to the family
        </text>
        <text className="what" x="158" y="131">
          if the visa is refused
        </text>
        <path className="tear" d="M414 34V192" />
        <path className="pen-line" d="M438 150L450 164M450 150L438 164M458 166H534" />
        <path className="signature" d={SIGNATURE} pathLength="1" />
        <text className="signer" x="486" y="192" textAnchor="middle">
          Demo school
        </text>
      </svg>
      {isRefused && (
        <div className="pass-stamp">
          <Stamp word="Refused" />
        </div>
      )}
    </div>
  );
}
