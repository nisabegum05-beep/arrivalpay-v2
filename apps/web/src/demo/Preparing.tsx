import type { CSSProperties } from "react";
import { Student } from "../drawings/Student.tsx";
import { Button } from "../ui/Button.tsx";
import { TransactionLink } from "../ui/TransactionLink.tsx";
import { isBusy } from "./action.ts";
import type { Demo } from "./demo.ts";
import { type SetupStepText, setupSteps } from "./setup-steps.ts";
import { type DemoState, hasHappened } from "./state.ts";
import "./preparing.css";

/** What really happens before the first step, one transaction after the other. */
export function Preparing({ demo }: { demo: Pick<Demo, "state" | "setUp"> }) {
  const { state } = demo;
  const { setup } = state;
  const steps = setupSteps(state.example, state.wallet !== undefined);
  const doneCount = steps.filter(({ id }) => hasHappened(state, id)).length;
  const isBack = doneCount === steps.length;
  return (
    <section className="preparing">
      <h1>{isBack ? "Welcome back" : "Getting your demo ready"}</h1>
      <p>
        {isBack
          ? "Reading where you were."
          : "You get your own test accounts and your own refund. All of it is made right now."}
      </p>
      <div className="track" style={{ "--done": doneCount / steps.length } as CSSProperties}>
        <Student pose={setup.phase === "running" ? "running" : "waiting"} />
      </div>
      <WaitsFor state={state} />
      {!isBack && <StepList steps={steps} state={state} />}
      {setup.phase === "failed" && (
        <div className="notice" role="alert">
          <p>{setup.message}</p>
          <Button kind="small" onPress={() => void demo.setUp()}>
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}

/** What has to happen before the next step can start. */
function WaitsFor({ state: { earlier, actions } }: { state: DemoState }) {
  return (
    <>
      {earlier && (
        <p role="status">
          Looking for the result of{" "}
          <TransactionLink hash={earlier}>your last transaction</TransactionLink>. Nothing new is
          sent until it is known.
        </p>
      )}
      {actions.wallet?.phase === "signing" && (
        <p className="wallet-asks" role="status">
          Your wallet is asking you to sign. Open it to go on.
        </p>
      )}
    </>
  );
}

function StepList({ steps, state }: { steps: SetupStepText[]; state: DemoState }) {
  const first = steps.find(({ id }) => !hasHappened(state, id));
  const markOf = ({ id }: SetupStepText) => {
    if (hasHappened(state, id)) return "done";
    return id === first?.id || isBusy(state.actions[id]) ? "now" : "next";
  };
  return (
    <ol style={{ "--steps": steps.length } as CSSProperties}>
      {steps.map((step) => (
        <li key={step.id} data-mark={markOf(step)}>
          <strong>{step.title}</strong>
          <span className="soft">{step.text}</span>
        </li>
      ))}
    </ol>
  );
}
