import type { CSSProperties } from "react";
import { Mouse } from "../mouse/Mouse.tsx";
import { Button } from "../ui/Button.tsx";
import { TransactionLink } from "../ui/TransactionLink.tsx";
import type { Demo } from "./demo.ts";
import { SETUP_STEPS } from "./setup-steps.ts";
import { hasHappened } from "./state.ts";
import "./preparing.css";

/** What really happens before the first step, one transaction after the other. */
export function Preparing({ demo }: { demo: Demo }) {
  const { setup, earlier } = demo.state;
  const isDone = SETUP_STEPS.map(({ id }) => hasHappened(demo.state, id));
  const doneCount = isDone.filter(Boolean).length;
  const isBack = doneCount === SETUP_STEPS.length;
  const isRunning = setup.phase === "running";
  return (
    <section className="preparing">
      <h1>{isBack ? "Welcome back" : "Getting your demo ready"}</h1>
      <p>
        {isBack
          ? "Reading where you were."
          : "You get your own test accounts and your own refund. All of it is made right now."}
      </p>
      <div className="track" style={{ "--done": doneCount / SETUP_STEPS.length } as CSSProperties}>
        <div className="student">
          <Mouse pose={isRunning ? "running" : "waiting"} />
        </div>
      </div>
      {earlier && (
        <p role="status">
          Looking for the result of{" "}
          <TransactionLink hash={earlier}>your last transaction</TransactionLink>. Nothing new is
          sent until it is known.
        </p>
      )}
      {!isBack && (
        <ol>
          {SETUP_STEPS.map(({ id, title, text }, index) => (
            <li key={id} data-mark={isDone[index] ? "done" : index === doneCount ? "now" : "next"}>
              <strong>{title}</strong>
              <span className="soft">{text}</span>
            </li>
          ))}
        </ol>
      )}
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
