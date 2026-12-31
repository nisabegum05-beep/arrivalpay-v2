import type { ComponentType, ReactNode } from "react";
import type { RolePage } from "../app/route.ts";
import { Chooser } from "../start/Chooser.tsx";
import type { Demo } from "./demo.ts";
import { NextStepCard } from "./NextStepCard.tsx";
import { PlayCard } from "./PlayCard.tsx";
import { Preparing } from "./Preparing.tsx";
import { startDemo, useDemo, usePlay } from "./use-demo.ts";

type Screen = ComponentType<{ demo: Demo; guide?: ReactNode }>;

/** A page that needs a demo: the visitor first picks an example, then waits until it is ready. */
export function withDemo(Screen: Screen, role?: RolePage): ComponentType {
  return function Page() {
    const demo = useDemo();
    const play = usePlay();
    if (!demo) return <Chooser isForLink={!role} onPick={startDemo} />;
    const { setup, facts } = demo.state;
    if (setup.phase !== "ready" || !facts) return <Preparing demo={demo} />;
    if (!role) return <Screen demo={demo} />;
    // The end stays with the family. Elsewhere the visitor goes on.
    const isPlayed = play?.view?.phase === "on" || (play && role === "family");
    const guide = isPlayed ? (
      <PlayCard play={play} state={demo.state} page={role} />
    ) : (
      <NextStepCard demo={demo} page={role} />
    );
    return <Screen demo={demo} guide={guide} />;
  };
}
