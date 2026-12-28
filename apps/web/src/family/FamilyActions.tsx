import { isBusy } from "../demo/action.ts";
import { ActionButton } from "../ui/ActionButton.tsx";
import { ActionNotice } from "../ui/ActionNotice.tsx";
import { BankRefund } from "./BankRefund.tsx";
import type { FamilyAction, FamilyView } from "./family-state.ts";
import type { FamilyControls } from "./FamilyScreen.tsx";

const LABELS: Record<FamilyAction, string> = {
  claim: "Get my refund",
  record: "Record the refusal",
  close: "Close the promise",
};

type Props = { view: FamilyView; amount: string; demo: FamilyControls };

export function FamilyActions({ view, amount, demo }: Props) {
  const { main, canReportBankRefund } = view;
  const { actions } = demo.state;
  const settling = main && actions[main];
  const { release } = actions;
  const lookAgain = () => void demo.lookAgain("family");
  // It can still run, so nothing new is offered until its result is known.
  const open = [settling, release].find((action) => action?.phase === "unknown");
  if (open) return <ActionNotice state={open} onLookAgain={lookAgain} />;
  if (!main) return null;
  return (
    <div className="actions">
      {!isBusy(release) && (
        <>
          <ActionButton
            state={settling}
            onPress={() => void demo.settle(main)}
            onLookAgain={lookAgain}
          >
            {LABELS[main]}
          </ActionButton>
          <p className="soft">With this step your application number becomes public.</p>
        </>
      )}
      {canReportBankRefund && !isBusy(settling) && (
        <BankRefund amount={amount} release={release} onConfirm={() => void demo.release()} />
      )}
      <ActionNotice state={release} onLookAgain={lookAgain} />
    </div>
  );
}
