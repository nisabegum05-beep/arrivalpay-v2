import { createContext, type ReactNode, useContext } from "react";
import { shake } from "./shake.ts";

/** Which of the three drawings of the same doodle this is. */
export const Frame = createContext(0);

const LINE = 9;
const round = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

type Path = { d: string; width?: number; color?: string };

export function Line({ d, width = LINE, color = "var(--ink)" }: Path) {
  const shaken = shake(d, useContext(Frame));
  return <path d={shaken} fill="none" stroke={color} strokeWidth={width} {...round} />;
}

export function Shape({ d, width = LINE, color = "var(--paper)" }: Path) {
  const shaken = shake(d, useContext(Frame));
  return <path d={shaken} fill={color} stroke="var(--ink)" strokeWidth={width} {...round} />;
}

export function Fill({ d, color }: { d: string; color: string }) {
  return <path d={shake(d, useContext(Frame), 1)} fill={color} />;
}

type DotProps = { x: number; y: number; rx: number; ry?: number; color?: string };
export function Dot({ x, y, rx, ry = rx, color = "#fff" }: DotProps) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} />;
}

/** A path and how thick the limb is. */
export type Limb = readonly [d: string, width: number];
/** Limbs that move together, by the name of their animation. */
export type Moving = { name: string; limbs: readonly Limb[] };

type LimbsProps = { parts: readonly (Limb | Moving)[]; color?: string };
/**
 * Limbs that melt into one outline: every ink line first, every filling after. A moving group is in
 * both layers under the same name, so both layers move the same way.
 */
export function Limbs({ parts, color = "var(--fur)" }: LimbsProps) {
  const layer = (draw: (limb: Limb) => ReactNode) =>
    parts.map((part, index) =>
      "name" in part ? (
        <g key={index} className={part.name}>
          {part.limbs.map(draw)}
        </g>
      ) : (
        <g key={index}>{draw(part)}</g>
      ),
    );
  return (
    <>
      {layer(([d, width]) => (
        <Line key={d} d={d} width={width + 2 * LINE} />
      ))}
      {layer(([d, width]) => (
        <Line key={d} d={d} width={width} color={color} />
      ))}
    </>
  );
}
