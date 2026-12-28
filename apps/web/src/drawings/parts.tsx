import type { ReactNode } from "react";
import { Dot, Fill, Limbs, Line, Shape } from "./ink.tsx";

type Placed = { at: string };

function Ears({ tilt }: { tilt: number }) {
  return (
    <>
      <g transform={`translate(-108 -72) rotate(${-tilt - 6}) scale(1.26)`}>
        <Shape
          d="M-10 34C-44 40 -66 12 -58 -18C-50 -48 -12 -56 12 -36C34 -18 30 26 -10 34Z"
          color="var(--fur)"
        />
        <Fill
          d="M-14 18C-34 22 -46 4 -41 -13C-35 -31 -14 -36 0 -24C14 -13 10 13 -14 18Z"
          color="var(--ear)"
        />
      </g>
      <g transform={`translate(112 -76) rotate(${tilt + 6}) scale(1.26)`}>
        <Shape
          d="M8 34C44 42 68 14 60 -18C52 -50 12 -58 -12 -36C-34 -16 -28 26 8 34Z"
          color="var(--fur)"
        />
        <Fill
          d="M14 18C35 23 47 5 43 -13C37 -32 15 -37 1 -25C-13 -12 -10 13 14 18Z"
          color="var(--ear)"
        />
      </g>
    </>
  );
}

/** The outline is one stroke whose ends miss each other a little, as a hand would draw it. */
function Skull() {
  return (
    <>
      <Fill
        d="M-129 14C-138 -62 -84 -110 -4 -114C78 -118 138 -70 135 4C132 72 82 112 0 114C-80 116 -120 82 -129 14Z"
        color="var(--fur)"
      />
      <Line d="M-104 76C-128 48 -138 0 -128 -36C-112 -88 -62 -112 -4 -114C78 -118 138 -70 135 4C132 72 82 112 0 114C-48 115 -86 104 -112 80" />
      <Dot x={-90} y={34} rx={17} ry={9} color="var(--ear)" />
      <Dot x={94} y={30} rx={17} ry={9} color="var(--ear)" />
      <Line d="M-110 36L-152 26" width={5} />
      <Line d="M-108 52L-150 58" width={5} />
      <Line d="M116 32L158 20" width={5} />
      <Line d="M113 50L156 55" width={5} />
    </>
  );
}

/** A graduation cap, because the mouse is a student. In a run its tassel flies behind. */
export function Cap({ at, isFlying = false }: Placed & { isFlying?: boolean }) {
  return (
    <g transform={at}>
      <g className="cap">
        <Shape
          d="M-72 -2C-76 14 -76 30 -74 46C-34 62 38 60 78 42C80 26 78 10 74 -4Z"
          color="var(--teal-deep)"
        />
        <Shape d="M2 -44L128 -6L4 34L-122 -2Z" color="var(--teal)" />
        <Line d="M-94 -3L3 27L62 8" width={4} color="var(--teal-light)" />
        <g className="tassel">
          <Line
            d={
              isFlying
                ? "M2 -5C-44 -14 -98 -22 -140 -12"
                : "M2 -5C42 -9 80 -8 100 0C108 12 109 28 108 44"
            }
          />
          <Shape
            d={
              isFlying
                ? "M-140 -21C-158 -27 -178 -25 -191 -14C-178 -10 -181 -4 -189 3C-172 7 -154 3 -139 -4Z"
                : "M101 42C95 58 95 74 99 88L108 81L117 89C121 72 121 56 115 42Z"
            }
            width={7}
            color="var(--red)"
          />
        </g>
        <Dot x={2} y={-6} rx={7} ry={4.5} color="var(--ink)" />
      </g>
    </g>
  );
}

type HeadProps = Placed & { children: ReactNode; tilt?: number; cap?: ReactNode };
/** `children` is the face. */
export function Head({ at, children, tilt = 0, cap }: HeadProps) {
  return (
    <g transform={at}>
      <g className="head">
        <Ears tilt={tilt} />
        <Skull />
        {children}
        {cap}
      </g>
    </g>
  );
}

export function Bag({ at }: Placed) {
  return (
    <g transform={at}>
      <Line d="M-20 2C-22 -24 -16 -28 0 -28C18 -28 22 -22 20 2" width={12} />
      <Shape
        d="M-50 0C-20 -4 26 -3 52 1C56 24 55 52 51 74C20 79 -22 78 -53 75C-57 50 -55 24 -50 0Z"
        color="var(--red-bright)"
      />
      <Line d="M-30 2L-31 72" width={7} />
      <Line d="M31 2L30 72" width={7} />
      <Dot x={0} y={37} rx={15} color="var(--peach)" />
      <path d="M-10 37L11 28L3 47L0 40Z" fill="var(--teal-deep)" />
    </g>
  );
}

export function OkHand({ at }: Placed) {
  return (
    <g transform={at}>
      <g className="ok-hand">
        <Limbs
          parts={[
            ["M22 -14L12 -78", 21],
            ["M34 -8L49 -70", 21],
            ["M42 4L82 -44", 20],
            ["M0 -23A23 23 0 1 0 0.1 -23Z", 19],
            ["M28 6L18 38", 34],
          ]}
        />
      </g>
    </g>
  );
}

export function OpenHand({ at }: Placed) {
  return (
    <g transform={at}>
      <Limbs
        parts={[
          ["M0 0L1 1", 25],
          ["M-8 -8L-16 -22", 12],
          ["M1 -10L2 -28", 12],
          ["M10 -7L20 -20", 12],
        ]}
      />
    </g>
  );
}
