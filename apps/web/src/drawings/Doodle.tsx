import type { ReactNode } from "react";
import { Frame } from "./ink.tsx";
import "./doodle.css";

const FRAMES = [0, 1, 2];

type Props = {
  name: string;
  size: [width: number, height: number];
  /** What the drawing refers to by its id, once for all three. */
  defs?: ReactNode;
  children: ReactNode;
};

/** Drawn three times, each with a slightly different hand, and shown in turn. */
export function Doodle({ name, size, defs, children }: Props) {
  return (
    <svg className={`doodle ${name}`} viewBox={`0 0 ${size.join(" ")}`} aria-hidden="true">
      {defs}
      {FRAMES.map((frame) => (
        <g key={frame} className="frame">
          <Frame value={frame}>
            <g className="body">{children}</g>
          </Frame>
        </g>
      ))}
    </svg>
  );
}
