import type { ReactNode } from "react";
import { type ActionState, progressText } from "../demo/action.ts";
import { ActionNotice } from "./ActionNotice.tsx";
import { Button } from "./Button.tsx";

type Props = {
  /** The latest try, or nothing when it was not tried yet. */
  state: ActionState | undefined;
  onPress: () => void;
  onLookAgain: () => void;
  kind?: "main" | "second" | "small";
  children: ReactNode;
};

/** Sends a transaction and says what became of it. Not offered again while that is not known. */
export function ActionButton({ state, onPress, onLookAgain, kind, children }: Props) {
  return (
    <>
      {state?.phase !== "unknown" && (
        <Button kind={kind} progress={state && progressText(state)} onPress={onPress}>
          {children}
        </Button>
      )}
      <ActionNotice state={state} onLookAgain={onLookAgain} />
    </>
  );
}
