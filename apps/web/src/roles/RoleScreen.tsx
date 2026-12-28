import type { ReactNode } from "react";
import { hasShortTimes } from "../demo/examples.ts";
import { familyFacts } from "../demo/facts.ts";
import { type DemoState, repaidOf } from "../demo/state.ts";
import { familySteps } from "../family/family-state.ts";
import { Proof } from "./Proof.tsx";
import { Sentence } from "./Sentence.tsx";
import { Steps } from "./Steps.tsx";
import "./role.css";

/** What every page of a person gets. `guide` tells the visitor of the demo who is next. */
export type ScreenProps<Controls> = { demo: Controls; guide?: ReactNode };

type Props = {
  state: DemoState;
  /** Names the main card for a screen reader. */
  label: string;
  view: { title: string; text: string };
  drawing: ReactNode;
  guide: ReactNode;
  /** Between the guide and the proof. */
  beside?: ReactNode;
  isCounting?: boolean;
  children: ReactNode;
};

/** Every person finds everything in the same place, so that switching between them is easy. */
export function RoleScreen(props: Props) {
  const { state, label, view, drawing, guide, beside, isCounting, children } = props;
  const { example, facts, log } = state;
  return (
    <div className="role">
      <Steps steps={familySteps(familyFacts(facts!, example), repaidOf(state))} />
      <div className="columns">
        <section className="main-card card" aria-label={label}>
          {hasShortTimes(example) && (
            <p className="short-times">
              <strong>Short time limits</strong> The days of the rules are seconds here.
            </p>
          )}
          <div className="situation">
            <Sentence {...view} isCounting={isCounting} />
            <div className="drawing">{drawing}</div>
          </div>
          {children}
        </section>
        <aside>
          {guide}
          {beside}
          <Proof log={log} />
        </aside>
      </div>
    </div>
  );
}
