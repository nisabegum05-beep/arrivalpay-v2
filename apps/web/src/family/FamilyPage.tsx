import { Chooser } from "../demo/Chooser.tsx";
import { NextStepCard } from "../demo/NextStepCard.tsx";
import { Preparing } from "../demo/Preparing.tsx";
import { useDemo } from "../demo/use-demo.ts";
import { FamilyScreen } from "./FamilyScreen.tsx";

export function FamilyPage() {
  const demo = useDemo();
  if (!demo) return <Chooser />;
  const { setup, facts } = demo.state;
  if (setup.phase !== "ready" || !facts) return <Preparing demo={demo} />;
  return <FamilyScreen demo={demo} guide={<NextStepCard demo={demo} />} />;
}
