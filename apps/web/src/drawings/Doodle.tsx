import { type ReactNode, useEffect, useRef } from "react";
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
    <svg
      ref={useSleep()}
      className={`doodle ${name}`}
      viewBox={`0 0 ${size.join(" ")}`}
      aria-hidden="true"
    >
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

/** A drawing outside the window stands still. All of them together keep a phone busy. */
function useSleep() {
  const drawing = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      drawing.current?.toggleAttribute("data-asleep", !entry?.isIntersecting),
    );
    observer.observe(drawing.current!);
    return () => observer.disconnect();
  }, []);
  return drawing;
}
