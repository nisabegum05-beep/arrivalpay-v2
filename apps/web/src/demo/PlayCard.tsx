import type { RolePage } from "../app/route.ts";
import { shown } from "../ui/amount.ts";
import { Button } from "../ui/Button.tsx";
import { TransactionLink } from "../ui/TransactionLink.tsx";
import type { Play } from "./play.ts";
import { type DemoState, proofOf } from "./state.ts";
import { PROMISED } from "./terms.ts";
import "./next-step.css";
import "./play-card.css";

type Props = { play: Pick<Play, "view" | "stop">; state: DemoState; page: RolePage };

/** Takes the place of the next step while the demo is played: what happens now, in one sentence. */
export function PlayCard({ play, state, page }: Props) {
  const { phase, text } = play.view!;
  const isOver = phase === "over";
  const proof = isOver && proofOf(state, "claim");
  return (
    <section className="next-step play card" data-over={isOver} aria-label="What happens now">
      <div key={text + page} className="next-step-text" role="status">
        {isOver && <h2>0 → {shown(PROMISED)}</h2>}
        <p>{text}</p>
        {proof && (
          <p>
            <TransactionLink hash={proof}>See the payment on Stellar</TransactionLink>
          </p>
        )}
      </div>
      <Button kind="small" onPress={() => play.stop()}>
        {isOver ? "Go on myself" : "Stop, I'll do it myself"}
      </Button>
    </section>
  );
}
