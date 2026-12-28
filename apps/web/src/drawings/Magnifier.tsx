import { memo } from "react";
import { Doodle } from "./Doodle.tsx";
import { ProudFace, SmugFace } from "./faces.tsx";
import { Fill, Limbs, Line, Shape } from "./ink.tsx";
import "./people.css";

/** The list that it reads. A tick stands on it once it is done. */
function Paper({ isDone }: { isDone: boolean }) {
  return (
    <g className="paper" transform="translate(438 372) rotate(9)">
      <Shape d="M-52 -66C-16 -70 20 -69 54 -66C57 -22 56 24 53 68C18 72 -18 71 -53 67C-56 24 -55 -22 -52 -66Z" />
      <Line d="M-32 -40L32 -42" width={6} />
      <Line d="M-32 -18L20 -20" width={6} />
      {isDone ? (
        <Line d="M-26 22L-6 44L34 2" width={11} color="var(--teal-deep)" />
      ) : (
        <Line d="M-32 6L30 4M-32 30L14 28" width={6} />
      )}
    </g>
  );
}

/** A checker: it looks at the published list very closely. */
export const Magnifier = memo(function Magnifier({ isDone }: { isDone: boolean }) {
  return (
    <Doodle name="magnifier" size={[520, 540]}>
      <Limbs
        parts={[
          ["M206 470C205 484 202 494 198 504", 17],
          ["M252 470C253 484 256 494 262 504", 17],
          ["M198 505L178 511", 15],
          ["M262 505L282 511", 15],
          ["M208 414C164 420 140 440 150 456C162 470 188 462 206 450", 19],
        ]}
      />
      <Shape
        d="M204 366C220 362 240 362 256 366C260 404 259 442 255 478C238 483 220 483 204 478C200 442 200 404 204 366Z"
        color="var(--teal-deep)"
      />
      <Limbs parts={[["M254 412C300 436 350 430 392 398", 19]]} />
      <g className="lens">
        <Shape
          d="M228 40C322 38 392 108 392 202C392 298 320 368 228 368C134 368 64 298 64 204C64 110 134 42 228 40Z"
          color="var(--teal)"
        />
        <Shape
          d="M228 74C302 73 358 128 358 202C358 278 302 334 228 334C154 334 98 278 98 204C98 130 154 76 228 74Z"
          color="var(--ice)"
          width={7}
        />
        <Fill d="M128 150C142 122 168 104 196 100C172 116 152 136 140 160Z" color="#fff" />
        <g transform="translate(228 212) scale(0.94)">{isDone ? <SmugFace /> : <ProudFace />}</g>
      </g>
      <Paper isDone={isDone} />
    </Doodle>
  );
});
