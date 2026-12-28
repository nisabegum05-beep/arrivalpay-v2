import { useState } from "react";
import { type ActionState, progressText } from "../demo/action.ts";
import { Button } from "../ui/Button.tsx";

type Props = { amount: string; release: ActionState | undefined; onConfirm: () => void };

/** The school can also pay by bank. The family is asked twice, because this ends the promise. */
export function BankRefund({ amount, release, onConfirm }: Props) {
  const [isAsking, setIsAsking] = useState(false);
  const progress = release && progressText(release);
  if (!isAsking && !progress)
    return (
      <button type="button" className="text-button" onClick={() => setIsAsking(true)}>
        The school paid me by bank
      </button>
    );
  return (
    <div className="bank-refund" role="group" aria-label="Refund by bank">
      <p>
        <strong>Did you get {amount} by bank?</strong> Then the promise closes, and you cannot get
        this refund here any more.
      </p>
      <Button kind="small" progress={progress} onPress={onConfirm}>
        Yes, I got {amount} by bank
      </Button>
      {!progress && (
        <button type="button" className="text-button" onClick={() => setIsAsking(false)}>
          No, go back
        </button>
      )}
    </div>
  );
}
