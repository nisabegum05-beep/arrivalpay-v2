import { useStart } from "../app/use-start.ts";
import { Chooser } from "./Chooser.tsx";

export function StartPage() {
  const { start, problem } = useStart();
  return (
    <>
      <Chooser onPick={start} />
      {problem && <p role="alert">{problem}</p>}
    </>
  );
}
