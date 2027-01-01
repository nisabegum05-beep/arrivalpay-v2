import { type CSSProperties, memo, useId } from "react";
import { Doodle } from "./Doodle.tsx";
import { CryingFace, JoyFace, ProudFace, SmugFace, WorriedFace } from "./faces.tsx";
import { Dot, Fill, Line, Shape } from "./ink.tsx";
import "./people.css";

const GLASS =
  "M146 152C112 172 92 204 92 250C88 330 90 410 102 474C160 494 370 494 426 474C438 410 440 330 436 250C436 204 416 172 382 152Z";
const FACES = {
  calm: <ProudFace />,
  worried: <WorriedFace />,
  happy: <JoyFace />,
  smug: <SmugFace />,
  crying: <CryingFace />,
};

type Props = {
  mood: keyof typeof FACES;
  /** How full it is, from 0 to 1. */
  level: number;
};

function Coin({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shape
        d="M0 -24C16 -25 27 -13 26 1C25 16 14 25 0 25C-16 25 -26 14 -26 0C-26 -14 -15 -24 0 -24Z"
        color="var(--peach)"
        width={7}
      />
      <Line d="M-8 2L10 -7L2 11L-1 4Z" width={5} />
    </g>
  );
}

/** The agency: the money that it keeps ready, and how much of it is there. */
export const MoneyJar = memo(function MoneyJar({ mood, level }: Props) {
  const inside = useId();
  const glass = (
    <clipPath id={inside}>
      <path d={GLASS} />
    </clipPath>
  );
  return (
    <Doodle name="money-jar" size={[528, 540]} defs={glass}>
      <Fill d={GLASS} color="var(--paper)" />
      <g clipPath={`url(#${inside})`}>
        <g className="jar-money" style={{ "--level": level } as CSSProperties}>
          <Coin x={176} y={176} />
          <Coin x={352} y={180} />
          <Coin x={266} y={170} />
          <Fill
            d="M70 190C120 174 160 204 212 190C262 176 300 206 352 190C396 178 430 200 460 188L460 520L70 520Z"
            color="var(--teal-light)"
          />
          <Line
            d="M70 190C120 174 160 204 212 190C262 176 300 206 352 190C396 178 430 200 460 188"
            width={7}
          />
        </g>
      </g>
      <Line d={GLASS} />
      <Line d="M124 226C118 250 117 280 118 306" width={7} color="#fff" />
      <Shape
        d="M136 88C220 80 310 80 392 88C397 110 397 130 392 152C310 160 220 160 136 152C131 130 131 110 136 88Z"
        color="var(--teal-deep)"
      />
      <Line d="M160 118C230 112 300 112 368 118" width={5} color="var(--teal-light)" />
      <g transform="translate(264 344) scale(0.98)">
        <Dot x={-94} y={44} rx={17} ry={9} color="var(--ear)" />
        <Dot x={98} y={40} rx={17} ry={9} color="var(--ear)" />
        {FACES[mood]}
      </g>
    </Doodle>
  );
});
