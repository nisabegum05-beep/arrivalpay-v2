import { navigate } from "../app/navigation.ts";
import type { DemoId } from "../examples/cards.ts";

const NAMES: Record<DemoId, string> = {
  refused: "The visa is refused",
  approved: "The visa is approved",
  "too-low": "The ready money is too low",
  late: "The school pays late",
};

type Props = { current: DemoId; wallet: string | undefined };

/** At the end. Each of these starts with new accounts and a new promise. A wallet stays the family. */
export function OtherExamples({ current, wallet }: Props) {
  const all = Object.keys(NAMES) as DemoId[];
  return (
    <div className="other-examples">
      <p>Try it another way:</p>
      <ul>
        {all.map((id) => (
          <li key={id}>
            <button
              type="button"
              className="chip"
              onClick={() => void navigate("/family", { example: id, wallet })}
            >
              {NAMES[id]}
              {id === current && <span className="soft"> again</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
