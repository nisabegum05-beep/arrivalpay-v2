import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Demo } from "../demo/demo.ts";
import { familyFacts } from "../demo/facts.ts";
import { Mouse, type Pose } from "../mouse/Mouse.tsx";
import { shown } from "../ui/amount.ts";
import { FamilyActions } from "./FamilyActions.tsx";
import { type FamilyState, familySteps, familyView } from "./family-state.ts";
import { FlyingMoney } from "./FlyingMoney.tsx";
import { Money } from "./Money.tsx";
import { moneyView } from "./money-view.ts";
import { Proof } from "./Proof.tsx";
import { ReadyMoney } from "./ReadyMoney.tsx";
import { Steps } from "./Steps.tsx";
import { Ticket } from "./Ticket.tsx";
import "./family.css";

export type FamilyControls = Pick<Demo, "state" | "claim" | "release" | "lookAgain">;
const POSES: Partial<Record<FamilyState, Pose>> = {
  "refund-ready": "ok",
  "approval-open": "ok",
  paid: "cheering",
  approved: "cheering",
};

/** `guide` tells the visitor of the demo what to do as somebody else. */
export function FamilyScreen({ demo, guide }: { demo: FamilyControls; guide?: ReactNode }) {
  const { example, facts, log } = demo.state;
  const known = familyFacts(facts!, example);
  const view = familyView(known);
  const { promise, reserve, balances, school } = facts!;
  const money = moneyView(view.state, balances.family, promise?.amount ?? 0n);
  const [refund, readyMoney] = [useRef<HTMLElement>(null), useRef<HTMLElement>(null)];
  // What was already so when this screen opened is not celebrated again after a reload.
  const [atFirst] = useState({ state: view.state, hasArrived: money.hasArrived });
  const isLanding = money.hasArrived && !atFirst.hasArrived;
  const sentence = useRef<HTMLDivElement>(null);
  // The pressed button can be gone in the new state. Then the keyboard goes on from the sentence.
  useEffect(() => {
    if (document.activeElement === document.body) sentence.current?.focus({ preventScroll: true });
  }, [view.state]);
  return (
    <div className="family">
      <Steps steps={familySteps(known)} />
      <div className="columns">
        <section className="refund card" aria-label="Your refund">
          <div className="situation">
            <div
              key={view.state}
              ref={sentence}
              className={view.state === atFirst.state ? "" : "rise"}
              role="status"
              tabIndex={-1}
            >
              <h1>{view.title}</h1>
              <p>{view.text}</p>
            </div>
            <div className="student">
              <Mouse pose={POSES[view.state] ?? "waiting"} />
            </div>
          </div>
          <Ticket example={example} promise={promise} result={view.result} />
          <div className="pay-out">
            <Money view={money} place={refund} isLanding={isLanding} />
            <FamilyActions view={view} amount={shown(promise?.amount ?? 0n)} demo={demo} />
          </div>
        </section>
        <aside>
          {guide}
          <ReadyMoney
            reserve={reserve}
            openTotal={school.openTotal}
            status={promise?.status}
            place={readyMoney}
          />
          <Proof log={log} result={view.result} />
        </aside>
      </div>
      <FlyingMoney from={readyMoney} to={refund} isOnItsWay={isLanding} />
    </div>
  );
}
