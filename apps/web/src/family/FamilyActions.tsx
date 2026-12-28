import { type ActionState, isBusy, progressText } from "../demo/action.ts";
import { ActionNotice } from "../ui/ActionNotice.tsx";
import { Button } from "../ui/Button.tsx";
import { BankRefund } from "./BankRefund.tsx";
import type { FamilyAction, FamilyView } from "./family-state.ts";
import type { FamilyControls } from "./FamilyScreen.tsx";

const LABELS: Record<FamilyAction, string> = {
  claim: "Get my refund",
  record: "Record the refusal",
  close: "Close the promise",
};
const IDLE: ActionState = { phase: "idle" };

type Props = { view: FamilyView; amount: string; demo: FamilyControls };

export function FamilyActions({ view, amount, demo }: Props) {
  const { claim = IDLE, release = IDLE } = demo.state.actions;
  const lookAgain = () => void demo.lookAgain("family");
  // It can still run, so nothing new is offered until its result is known.
  const open = [claim, release].find(({ phase }) => phase === "unknown");
  if (open) return <ActionNotice state={open} onLookAgain={lookAgain} />;
  if (!view.main) return null;
  return (
    <div className="family-actions">
      {!isBusy(release) && (
        <>
          <Button progress={progressText(claim)} onPress={() => void demo.claim()}>
            {LABELS[view.main]}
          </Button>
          <p className="soft">With this step your application number becomes public.</p>
          <ActionNotice state={claim} onLookAgain={lookAgain} />
        </>
      )}
      {view.canReportBankRefund && !isBusy(claim) && (
        <BankRefund amount={amount} release={release} onConfirm={() => void demo.release()} />
      )}
      <ActionNotice state={release} onLookAgain={lookAgain} />
    </div>
  );
}
