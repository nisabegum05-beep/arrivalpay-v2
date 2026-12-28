import type { PromiseStatus } from "@arrivalpay/stellar";
import type { ComponentProps } from "react";
import type { Demo } from "../demo/demo.ts";
import { hasShortTimes } from "../demo/examples.ts";
import { READY_MONEY } from "../demo/terms.ts";
import { MoneyJar } from "../drawings/MoneyJar.tsx";
import { BigNumber } from "../roles/BigNumber.tsx";
import { Level } from "../roles/Level.tsx";
import { RoleScreen, type ScreenProps } from "../roles/RoleScreen.tsx";
import { shareOf } from "../roles/share.ts";
import { ActionButton } from "../ui/ActionButton.tsx";
import { shown } from "../ui/amount.ts";
import { type AgencyView, agencyView } from "./agency-state.ts";
import { Schools } from "./Schools.tsx";
import { TakeOut } from "./TakeOut.tsx";
import "./agency.css";

export type AgencyControls = Pick<Demo, "state" | "addMoney" | "announceWithdrawal" | "lookAgain">;
const MOODS: Record<AgencyView["state"], ComponentProps<typeof MoneyJar>["mood"]> = {
  calm: "calm",
  "too-low": "worried",
  owed: "calm",
  back: "happy",
};

export function AgencyScreen({ demo, guide }: ScreenProps<AgencyControls>) {
  const { state } = demo;
  const { promise, reserve, school, balances, times, withdrawal } = state.facts!;
  const { openTotal } = school;
  const view = agencyView({
    status: promise?.status,
    agentPaidAt: promise?.agentPaidAt ?? 0,
    reserve,
    openTotal,
    own: balances.agent,
    lateGrace: times.lateGrace,
  });
  const owed = isOwed(promise?.status) ? openTotal : 0n;
  const promised = openTotal - owed;
  const filled = shareOf(reserve, READY_MONEY);
  return (
    <RoleScreen
      state={state}
      label="Your ready money"
      view={view}
      drawing={<MoneyJar mood={MOODS[view.state]} level={filled / 100} />}
      guide={guide}
      beside={<WhoGains />}
    >
      <Level filled={filled} striped={shareOf(promised, READY_MONEY)} />
      <div className="bottom-row">
        <div className="numbers-row">
          <BigNumber value={shown(reserve)} note="ready for refunds" />
          <BigNumber value={shown(promised)} note="promised to families" />
        </div>
        <AddMoney amount={view.canAdd} demo={demo} />
      </div>
      <Schools {...school} owed={owed} />
      {/* The days of an announcement would only be seconds there. */}
      {view.state !== "too-low" && !hasShortTimes(state.example) && (
        <TakeOut pending={withdrawal} demo={demo} />
      )}
    </RoleScreen>
  );
}

const isOwed = (status: PromiseStatus | undefined) => status === "OwedToAgent";

function AddMoney({ amount, demo }: { amount: string | undefined; demo: AgencyControls }) {
  if (!amount) return null;
  return (
    <div className="actions">
      <ActionButton
        state={demo.state.actions.add}
        onPress={() => void demo.addMoney()}
        onLookAgain={() => void demo.lookAgain("agent")}
      >
        Add {amount}
      </ActionButton>
    </div>
  );
}

function WhoGains() {
  return (
    <section className="side-card card">
      <h2>Why an agency does this</h2>
      <p>
        A family that has its money back can try another school with you. And the school owes you
        what you paid.
      </p>
    </section>
  );
}
