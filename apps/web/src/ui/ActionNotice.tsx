import type { ActionState } from "../demo/action.ts";
import { Button } from "./Button.tsx";
import { TransactionLink } from "./TransactionLink.tsx";
import "./action-notice.css";

type Props = { state: ActionState | undefined; onLookAgain: () => void };

/** What went wrong, or that nobody knows yet. Shows nothing while everything is fine. */
export function ActionNotice({ state, onLookAgain }: Props) {
  if (state?.phase !== "failed" && state?.phase !== "unknown") return null;
  return (
    <div className="notice" role="alert">
      <p>
        {state.message}{" "}
        {state.hash && <TransactionLink hash={state.hash}>See it on Stellar</TransactionLink>}
      </p>
      {state.phase === "unknown" && (
        <Button kind="small" onPress={onLookAgain}>
          Look again
        </Button>
      )}
    </div>
  );
}
