import { memo } from "react";
import { Doodle } from "./Doodle.tsx";
import { ProudFace } from "./faces.tsx";
import { Dot, Fill, Limbs, Line, Shape } from "./ink.tsx";
import { OpenHand } from "./parts.tsx";
import "./people.css";

/** The pen that signs, held up while there is something to sign. */
function PenArm() {
  return (
    <g className="pen-arm">
      <Limbs parts={[["M424 414C456 420 482 396 486 356", 21]]} />
      <g transform="translate(494 306) rotate(200)">
        <Shape
          d="M-13 -96C-6 -100 8 -100 14 -96L15 38L1 70L-14 38Z"
          color="var(--red-bright)"
          width={8}
        />
        <Shape d="M-14 38L1 70L15 38C6 43 -6 43 -14 38Z" color="var(--paper)" width={7} />
        <Fill d="M-5 57L1 70L6 57Z" color="var(--ink)" />
      </g>
      <OpenHand at="translate(488 340) rotate(-8)" />
    </g>
  );
}

function Column({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <Shape d="M-19 282C-6 279 8 279 20 282L18 482C6 485 -6 485 -18 482Z" color="var(--ice)" />
      <Line d="M-5 300L-6 464" width={5} />
      <Line d="M8 300L7 464" width={5} />
    </g>
  );
}

/** The school: it signs the promise. */
export const SchoolHouse = memo(function SchoolHouse({ hasPen }: { hasPen: boolean }) {
  return (
    <Doodle name="school-house" size={[540, 540]}>
      <g className="flag">
        <Line d="M252 118C253 88 252 58 253 26" />
        <Shape
          d="M256 30C286 20 312 42 344 32C346 48 345 64 344 78C314 88 286 66 256 76Z"
          color="var(--red-bright)"
        />
      </g>
      {hasPen && <PenArm />}
      <Shape d="M84 262C190 258 320 258 424 263C428 340 428 420 424 494C320 500 190 500 84 494C80 420 80 340 84 262Z" />
      <Column x={104} />
      <Column x={404} />
      <g transform="translate(252 388) scale(0.92)">
        <Dot x={-92} y={46} rx={17} ry={9} color="var(--ear)" />
        <Dot x={96} y={42} rx={17} ry={9} color="var(--ear)" />
        <ProudFace />
      </g>
      <Shape
        d="M40 264C90 226 190 160 252 114C320 160 416 226 470 266C330 258 180 258 40 264Z"
        color="var(--teal)"
      />
      <Shape
        d="M252 178C274 177 286 192 285 208C284 226 270 236 252 236C233 236 220 224 220 206C220 190 233 178 252 178Z"
        width={7}
      />
      <Line d="M252 192L252 208L264 215" width={6} />
      <Line d="M52 500C170 494 340 494 462 501" />
    </Doodle>
  );
});
