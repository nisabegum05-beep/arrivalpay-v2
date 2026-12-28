import type { Demo } from "../demo/demo.ts";
import type { Checker } from "../demo/people.ts";
import { Magnifier } from "../drawings/Magnifier.tsx";
import { RoleScreen, type ScreenProps } from "../roles/RoleScreen.tsx";
import { ActionButton } from "../ui/ActionButton.tsx";
import { CHECKS_NEEDED, type CheckersView, checkersView } from "./checkers-state.ts";
import { Decisions } from "./Decisions.tsx";
import "../roles/side-card.css";
import "./checkers.css";

export type CheckersControls = Pick<Demo, "state" | "confirm" | "lookAgain">;
const CHECKERS: readonly Checker[] = ["checker 1", "checker 2", "checker 3"];

export function CheckersScreen({ demo, guide }: ScreenProps<CheckersControls>) {
  const { state } = demo;
  const { example, facts } = state;
  const { list, confirmations } = facts!;
  const view = checkersView(list !== null, confirmations);
  return (
    <RoleScreen
      state={state}
      label="The published list"
      view={view}
      drawing={<Magnifier isDone={confirmations >= CHECKS_NEEDED} />}
      guide={guide}
      beside={<WhyThree />}
    >
      <Decisions example={example} list={list} />
      <div className="bottom-row">
        <Checks count={confirmations} hasList={list !== null} />
        <CheckAction view={view} demo={demo} />
      </div>
    </RoleScreen>
  );
}

function Checks({ count, hasList }: { count: number; hasList: boolean }) {
  const noteOf = (index: number) => {
    if (index < count) return "Confirmed";
    if (count >= CHECKS_NEEDED) return "Not needed";
    return hasList && index === count ? "Is next" : "Waits";
  };
  return (
    <ol className="checks">
      {CHECKERS.map((checker, index) => (
        <li key={checker} data-done={index < count}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="20" />
            {index < count ? (
              <path d="M14 25L21 33L35 16" />
            ) : (
              <text x="24" y="31" textAnchor="middle">
                {index + 1}
              </text>
            )}
          </svg>
          <strong>Checker {index + 1}</strong>
          <span className="soft">{noteOf(index)}</span>
        </li>
      ))}
    </ol>
  );
}

function CheckAction({ view, demo }: { view: CheckersView; demo: CheckersControls }) {
  if (!view.button) return null;
  const { label, checker } = view.button;
  return (
    <div className="actions">
      <ActionButton
        // Each checker has a button of their own, with its own progress.
        key={checker}
        state={demo.state.actions[checker]}
        onPress={() => void demo.confirm(checker)}
        onLookAgain={() => void demo.lookAgain(checker)}
      >
        {label}
      </ActionButton>
    </div>
  );
}

function WhyThree() {
  return (
    <section className="side-card card">
      <h2>Why three checkers?</h2>
      <p>
        No single person can decide who gets money. Two of three must confirm the same list, so one
        mistake or one lie is not enough.
      </p>
      <p className="soft">Here you play all three. In real use they are three different people.</p>
    </section>
  );
}
