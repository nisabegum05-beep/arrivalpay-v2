import type { ComponentType, ReactNode } from "react";
import type { RolePage } from "../app/route.ts";
import { Chooser } from "../start/Chooser.tsx";
import type { Demo } from "./demo.ts";
import { NextStepCard } from "./NextStepCard.tsx";
import { Preparing } from "./Preparing.tsx";
import { startDemo, useDemo } from "./use-demo.ts";

type Screen = ComponentType<{ demo: Demo; guide?: ReactNode }>;

/** A page that needs a demo: the visitor first picks an example, then waits until it is ready. */
export function withDemo(Screen: Screen, role?: RolePage): ComponentType {
  return function Page() {
    const demo = useDemo();
    if (!demo) return <Chooser isForLink={!role} onPick={startDemo} />;
    const { setup, facts } = demo.state;
    if (setup.phase !== "ready" || !facts) return <Preparing demo={demo} />;
    return <Screen demo={demo} guide={role && <NextStepCard demo={demo} page={role} />} />;
  };
}
