import { useRef } from "react";
import type { Demo } from "../demo/demo.ts";
import { hasShortTimes } from "../demo/examples.ts";
import { familyFacts } from "../demo/facts.ts";
import { SchoolHouse } from "../drawings/SchoolHouse.tsx";
import { familyView, isRepaid } from "../family/family-state.ts";
import { BigNumber } from "../roles/BigNumber.tsx";
import { FlyingMoney, tabOf } from "../roles/FlyingMoney.tsx";
import { RoleScreen, type ScreenProps } from "../roles/RoleScreen.tsx";
import { Ticket } from "../roles/Ticket.tsx";
import { useClock } from "../roles/use-clock.ts";
import { useNews } from "../roles/use-news.ts";
import { ActionButton } from "../ui/ActionButton.tsx";
import { shown } from "../ui/amount.ts";
import { SchoolLimit } from "./SchoolLimit.tsx";
import { type SchoolView, schoolView } from "./school-state.ts";

export type SchoolControls = Pick<Demo, "state" | "sign" | "repay" | "lookAgain" | "readClock">;

export function SchoolScreen({ demo, guide }: ScreenProps<SchoolControls>) {
  const { state } = demo;
  const { example, facts } = state;
  const { promise, asked, school, balances, times, now } = facts!;
  const { result } = familyView(familyFacts(facts!, example));
  const isFree = promise?.status === "OwedToAgent" && now <= promise.agentPaidAt + times.lateGrace;
  const isCounting = hasShortTimes(example) && isFree;
  const view = schoolView({
    promise,
    asked: asked.amount,
    isApproved: result === "Approved",
    times,
    now,
    clock: useClock(isCounting, demo),
  });
  const owes = promise?.status === "OwedToFamily" || promise?.status === "OwedToAgent";
  const debt = useRef<HTMLElement>(null);
  return (
    <RoleScreen
      state={state}
      label="Your promise"
      view={view}
      isCounting={isCounting}
      drawing={<SchoolHouse hasPen={!promise} />}
      guide={guide}
      beside={<SchoolLimit {...school} />}
    >
      <Ticket example={example} promise={promise} asked={asked} result={result} showsAccount />
      <div className="bottom-row">
        <div className="numbers-row">
          <BigNumber value={owes ? shown(promise.amount) : "0"} note="you owe now" place={debt} />
          <BigNumber value={shown(balances.school)} note="you have" />
        </div>
        <SchoolAction view={view} demo={demo} />
      </div>
      <FlyingMoney from={debt} to={tabOf("agency")} isOnItsWay={useNews(isRepaid(promise))} />
    </RoleScreen>
  );
}

function SchoolAction({ view, demo }: { view: SchoolView; demo: SchoolControls }) {
  const { sign, repay } = demo.state.actions;
  if (!view.button) return null;
  const isSigning = view.state === "asked";
  return (
    <div className="actions">
      <ActionButton
        state={isSigning ? sign : repay}
        onPress={() => void (isSigning ? demo.sign() : demo.repay())}
        onLookAgain={() => void demo.lookAgain("school")}
      >
        {view.button}
      </ActionButton>
      {isSigning && <p className="soft">Nobody can change the promise after this.</p>}
    </div>
  );
}
