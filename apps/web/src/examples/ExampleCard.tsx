import { CARDS, type ExampleId } from "./cards.ts";
import { Stamp } from "./Stamp.tsx";
import "./example-card.css";

type Props = {
  id: ExampleId;
  onPick: () => void;
  /** The student is held over this card or its country. */
  isLit?: boolean;
  /** The student has arrived. */
  isPicked?: boolean;
};

/** Starts one of the two examples. First what happens, then the country. */
export function ExampleCard({ id, onPick, isLit = false, isPicked = false }: Props) {
  const { result, outcome, country, number } = CARDS[id];
  return (
    <button
      type="button"
      className="example-card"
      data-example={id}
      data-lit={isLit || isPicked}
      onClick={onPick}
    >
      <span className="stamp-place">
        {/* A new key lets the stamp come down once more. */}
        <Stamp key={String(isPicked)} result={result} />
      </span>
      <strong>{outcome}</strong>
      <span className="soft">
        Example: {country}
        <br />
        <span className="number">{number}</span>
      </span>
    </button>
  );
}
