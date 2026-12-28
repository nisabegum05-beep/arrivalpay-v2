import { familyView } from "../family/family-state.ts";
import { ActionNotice } from "../ui/ActionNotice.tsx";
import { shown } from "../ui/amount.ts";
import { Button } from "../ui/Button.tsx";
import { type ActionState, progressText } from "./action.ts";
import type { Demo } from "./demo.ts";
import { familyFacts } from "./facts.ts";
import { type NextAction, nextStep } from "./next-step.ts";
import type { Person } from "./people.ts";
import { PROMISED } from "./terms.ts";
import { startDemo } from "./use-demo.ts";
import "./next-step.css";

const SIGNER: Record<NextAction, Person> = {
  sign: "school",
  "checker 1": "checker 1",
  "checker 2": "checker 2",
  repay: "school",
};
const IDLE: ActionState = { phase: "idle" };

/** Leads through the demo: one step at a time, and whose step it is. */
export function NextStepCard({ demo }: { demo: Demo }) {
  const { example, facts, actions } = demo.state;
  const { state } = familyView(familyFacts(facts!, example));
  const promise = facts!.promise;
  const isRepaid = promise?.status === "Closed" && promise.agentPaidAt > 0;
  const { title, text, button, isOver } = nextStep(state, isRepaid, shown(PROMISED));
  const current = (button && actions[button.action]) ?? IDLE;
  const run = (action: NextAction) => {
    if (action === "sign") return demo.sign();
    return action === "repay" ? demo.repay() : demo.confirm(action);
  };
  return (
    <section
      className="next-step card"
      data-sticks={button !== undefined || isOver === true}
      aria-label="Next step"
    >
      <div key={title} className="next-step-text">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {button && current.phase !== "unknown" && (
        <Button
          kind="small"
          progress={progressText(current)}
          onPress={() => void run(button.action)}
        >
          {button.label}
        </Button>
      )}
      {button && (
        <ActionNotice
          state={current}
          onLookAgain={() => void demo.lookAgain(SIGNER[button.action])}
        />
      )}
      {isOver && (
        <div className="again">
          <Button
            kind="small"
            onPress={() => startDemo(example.id === "refused" ? "approved" : "refused")}
          >
            {example.id === "refused" ? "Try an approved visa" : "Try a refused visa"}
          </Button>
          <button type="button" className="text-button" onClick={() => startDemo(example.id)}>
            Start again
          </button>
        </div>
      )}
    </section>
  );
}
