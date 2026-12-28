import { useRef } from "react";
import type { Demo } from "../demo/demo.ts";
import { familyFacts } from "../demo/facts.ts";
import type { Pose } from "../drawings/Mouse.tsx";
import { Student } from "../drawings/Student.tsx";
import { FlyingMoney } from "../roles/FlyingMoney.tsx";
import { Money } from "../roles/Money.tsx";
import { RoleScreen, type ScreenProps } from "../roles/RoleScreen.tsx";
import { Ticket } from "../roles/Ticket.tsx";
import { useNews } from "../roles/use-news.ts";
import { shown } from "../ui/amount.ts";
import { FamilyActions } from "./FamilyActions.tsx";
import { type FamilyState, type FamilyView, familyView } from "./family-state.ts";
import { moneyView } from "./money-view.ts";
import { ReadyMoney } from "./ReadyMoney.tsx";
import "./family.css";

export type FamilyControls = Pick<Demo, "state" | "settle" | "release" | "lookAgain">;
const POSES: Partial<Record<FamilyState, Pose>> = {
  "refund-ready": "ok",
  "refund-waits": "crawling",
  recorded: "crawling",
  paid: "cheering",
  "approval-open": "ok",
  approved: "thumbs-up",
};
/** Nobody has to crawl for a refund that can be had now. */
const poseOf = ({ state, main }: FamilyView): Pose =>
  main === "claim" ? "ok" : (POSES[state] ?? "waiting");

export function FamilyScreen({ demo, guide }: ScreenProps<FamilyControls>) {
  const { state } = demo;
  const { example, facts, wallet } = state;
  const { promise, asked, reserve, balances, school } = facts!;
  const view = familyView(familyFacts(facts!, example));
  const money = moneyView(view.state, balances.family, promise?.amount ?? 0n);
  const [refund, readyMoney] = [useRef<HTMLElement>(null), useRef<HTMLElement>(null)];
  const isLanding = useNews(money.hasArrived);
  return (
    <RoleScreen
      state={state}
      label="Your refund"
      view={view}
      drawing={<Student pose={poseOf(view)} />}
      guide={guide}
      beside={
        <ReadyMoney
          reserve={reserve}
          openTotal={school.openTotal}
          status={promise?.status}
          place={readyMoney}
        />
      }
    >
      <Ticket
        example={example}
        promise={promise}
        asked={asked}
        result={view.result}
        showsAccount={wallet !== undefined}
      />
      <div className="bottom-row">
        <Money view={money} place={refund} isLanding={isLanding} />
        <FamilyActions view={view} amount={shown(promise?.amount ?? 0n)} demo={demo} />
      </div>
      <FlyingMoney from={readyMoney} to={refund} isOnItsWay={isLanding} />
    </RoleScreen>
  );
}
