import { Dot, Fill, Limbs, Line, Shape } from "./ink.tsx";
import { Cap, Head, OpenHand } from "./parts.tsx";

/** Holds out its money and does not know if it will see it again. */
export function Crawling() {
  return (
    <>
      <Line d="M150 470C310 462 560 474 800 464" width={6} />
      <Line d="M700 486H778M726 500H764" width={5} />
      <g className="crawler">
        <g className="tail">
          <Line d="M740 366C798 356 818 306 784 286C762 276 744 292 754 308" />
        </g>
        <Limbs
          parts={[
            ["M600 366C640 354 690 360 718 392", 100],
            ["M716 448C742 452 764 452 784 446", 20],
          ]}
        />
        <g className="reach">
          <Money />
          <Arm />
          <Grip />
        </g>
        <g className="paw">
          <Limbs parts={[["M600 366C622 390 624 418 606 442", 23]]} />
          <OpenHand at="translate(602 446) rotate(196)" />
        </g>
        <Head at="translate(548 252) rotate(5)" cap={<Cap at="translate(48 -140) rotate(27)" />}>
          <PleadingFace />
        </Head>
      </g>
    </>
  );
}

/** Comes towards us, so it gets thicker on the way. */
function Arm() {
  return (
    <Shape d="M500 300C440 320 384 306 344 266C318 242 286 236 250 250L236 384C280 414 344 418 404 404C452 392 490 372 520 348Z" />
  );
}

const NOTE =
  "M-104 -56C-44 -68 40 -46 104 -60C98 -22 98 22 105 56C40 68 -44 46 -105 60C-98 20 -99 -18 -104 -56Z";
const FAN = [
  { turn: 80, color: "var(--teal)" },
  { turn: 60, color: "var(--teal-light)" },
];

function Money() {
  return (
    <g transform="translate(222 306)">
      {FAN.map(({ turn, color }) => (
        <g key={turn} transform={`rotate(${turn}) translate(-126 0)`}>
          <Shape d={NOTE} color={color} />
        </g>
      ))}
      <g transform="rotate(39) translate(-122 0)">
        <Shape d={NOTE} color="var(--teal-light)" />
        <Shape
          d="M2 -34C24 -35 38 -18 37 1C36 22 20 35 0 34C-22 34 -37 20 -36 -1C-35 -20 -20 -34 2 -34Z"
          width={6}
        />
        <Line
          d="M15 -13C8 -21 -13 -21 -14 -9C-15 3 15 -2 15 11C14 22 -9 22 -16 13M0 -26V26"
          width={6}
        />
      </g>
    </g>
  );
}

/** The thumb and two fingers around the notes. */
function Grip() {
  return (
    <>
      <Shape d="M292 350C318 348 330 374 318 398C304 424 264 432 238 420C224 408 236 382 254 368Z" />
      <Shape d="M252 312C284 306 300 334 288 364C270 396 222 414 190 402C172 388 184 358 206 340Z" />
      <Shape d="M196 268C232 262 250 290 238 322C220 358 160 374 122 360C96 344 100 306 130 290C152 280 174 272 196 268Z" />
    </>
  );
}

function PleadingFace() {
  return (
    <>
      <g className="eyes">
        <Fill
          d="M-88 -4C-92 -36 -74 -54 -53 -53C-30 -52 -20 -32 -22 -4C-24 20 -40 30 -55 29C-73 28 -86 16 -88 -4Z"
          color="var(--ink)"
        />
        <Dot x={-65} y={-29} rx={14} ry={13} />
        <Dot x={-42} y={-2} rx={9} ry={10} />
        <Dot x={-66} y={6} rx={6} />
        <Fill
          d="M28 -8C25 -38 43 -55 63 -54C86 -52 97 -34 94 -6C92 17 76 27 61 26C42 25 30 13 28 -8Z"
          color="var(--ink)"
        />
        <Dot x={52} y={-31} rx={14} ry={13} />
        <Dot x={76} y={-5} rx={9} ry={10} />
        <Dot x={51} y={4} rx={6} />
      </g>
      <Line d="M-92 26C-78 40 -44 42 -26 26" width={6} color="var(--teal)" />
      <Line d="M32 24C48 38 82 38 98 20" width={6} color="var(--teal)" />
      <g className="brows">
        <Line d="M-100 -58C-84 -74 -62 -84 -36 -90" />
        <Line d="M40 -80C64 -80 88 -70 106 -52" />
      </g>
      <Nose />
      <Line d="M-24 80C-10 64 20 62 38 76" />
      <Line d="M-4 92L20 90" width={6} />
      <g className="tear">
        <Shape
          d="M-92 40C-102 54 -106 66 -96 74C-84 80 -74 68 -80 54Z"
          width={6}
          color="var(--teal-light)"
        />
      </g>
    </>
  );
}

function Nose() {
  return (
    <>
      <Dot x={6} y={36} rx={13} ry={9} color="var(--ink)" />
      <Dot x={9} y={33} rx={3.5} ry={2} />
    </>
  );
}
