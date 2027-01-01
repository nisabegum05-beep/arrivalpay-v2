import { Mouse } from "../../drawings/Mouse.tsx";
import { Button } from "../../ui/Button.tsx";
import type { useStellarCheck } from "./use-stellar-check.ts";
import "./check.css";

type Props = Omit<ReturnType<typeof useStellarCheck>, "results">;

/** Every visitor can ask Stellar. The mouse shows how it goes, and the sentence says it. */
export function StellarCheck({ isAsking, end, pose, start }: Props) {
  return (
    <div className="stellar-check">
      <Button
        kind="second"
        onPress={() => void start()}
        {...(isAsking && { progress: "Asking Stellar…" })}
      >
        Check on Stellar now
      </Button>
      <div className="check-mouse" key={pose}>
        <Mouse pose={pose} />
      </div>
      <p role="status">
        {end?.sentence}
        {end?.time && <span>{end.time}</span>}
      </p>
    </div>
  );
}
