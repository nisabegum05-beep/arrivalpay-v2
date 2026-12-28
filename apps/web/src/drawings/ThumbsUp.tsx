import { Dot, Fill, Limbs, Line, Shape } from "./ink.tsx";
import { Cap, Head, OpenHand } from "./parts.tsx";

/** It worked. The thumb comes so close that it is bigger than the student. */
export function ThumbsUp() {
  return (
    <>
      <g className="tail">
        <Line d="M212 500C168 552 112 556 86 526C70 508 48 512 38 528" />
      </g>
      <Limbs
        parts={[
          ["M210 484C208 512 204 536 198 560", 17],
          ["M252 484C254 512 258 536 266 560", 17],
          ["M198 561L176 568", 15],
          ["M266 561L286 568", 15],
          ["M196 414C156 420 126 440 106 466", 21],
          ["M264 414C312 420 362 444 404 484", 30],
          ["M230 424C228 444 228 460 230 474", 84],
        ]}
      />
      <OpenHand at="translate(96 478) rotate(-142)" />
      <Head
        at="translate(222 312) rotate(-4) scale(0.94)"
        cap={<Cap at="translate(2 -142) rotate(-6)" />}
      >
        <SlyFace />
      </Head>
      <Sparkle at="translate(48 112)" />
      <Sparkle at="translate(612 170) scale(0.62)" />
      <g className="thumb">
        <Fist />
      </g>
    </>
  );
}

function Sparkle({ at }: { at: string }) {
  return (
    <g transform={at}>
      <g className="sparkle">
        <Shape
          d="M0 -44C4 -14 12 -6 34 0C12 6 4 14 0 44C-4 14 -12 6 -34 0C-12 -6 -4 -14 0 -44Z"
          width={7}
          color="var(--teal-light)"
        />
      </g>
    </g>
  );
}

const FINGERS = [
  "M438 312C492 296 576 298 622 314C656 328 656 370 622 382C568 394 492 392 446 384C412 374 410 324 438 312Z",
  "M444 382C498 370 584 372 628 386C660 400 658 438 626 450C572 462 500 460 452 452C420 442 418 394 444 382Z",
  "M452 450C502 440 580 442 620 454C650 468 646 504 616 514C566 524 506 522 460 516C430 506 428 462 452 450Z",
  "M462 514C506 506 570 508 604 518C630 532 626 562 598 570C556 578 510 576 472 570C444 560 442 524 462 514Z",
];

function Fist() {
  return (
    <>
      <Shape d="M378 392C364 336 340 274 328 208C316 136 332 78 382 70C436 64 464 108 470 168C476 218 490 266 520 308L560 520C556 566 516 592 466 590C408 588 380 556 378 506C376 462 386 430 378 392Z" />
      {FINGERS.map((finger) => (
        <Shape key={finger} d={finger} />
      ))}
      <Line
        d="M416 162C424 138 400 120 380 130C356 142 356 182 380 192C404 200 428 184 434 160"
        width={7}
      />
    </>
  );
}

function SlyFace() {
  return (
    <>
      <g className="eyes">
        <Line d="M-98 -14C-78 -30 -46 -30 -24 -14" />
        <Fill
          d="M-80 -22C-66 -28 -48 -28 -36 -22C-34 -2 -42 16 -57 17C-72 16 -82 -2 -80 -22Z"
          color="var(--ink)"
        />
        <Dot x={-50} y={-12} rx={7.5} ry={8} />
        <Line d="M26 -16C46 -32 80 -32 100 -14" />
        <Fill
          d="M42 -24C56 -30 74 -30 88 -23C90 -3 80 15 65 15C50 14 40 -4 42 -24Z"
          color="var(--ink)"
        />
        <Dot x={74} y={-13} rx={7.5} ry={8} />
      </g>
      <g className="brows">
        <Line d="M-96 -66C-74 -60 -50 -50 -30 -38" width={11} />
        <Line d="M30 -40C52 -54 76 -64 100 -70" width={11} />
      </g>
      <Dot x={4} y={28} rx={13} ry={9} color="var(--ink)" />
      <Dot x={7} y={25} rx={3.5} ry={2} />
      <Line d="M-72 48C-44 82 52 84 82 42" />
      <Line d="M-82 42L-64 52" width={8} />
      <Line d="M72 36L92 46" width={8} />
    </>
  );
}
