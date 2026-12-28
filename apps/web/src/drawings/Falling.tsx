import { Dot, Fill, type Limb, Limbs, Line, type Moving, Shape } from "./ink.tsx";
import { Cap, Head, OpenHand } from "./parts.tsx";

const LIMBS: readonly (Limb | Moving)[] = [
  { name: "left-arm", limbs: [["M236 406C172 398 104 354 76 288", 21]] },
  { name: "right-arm", limbs: [["M326 406C390 398 458 354 486 288", 21]] },
  {
    name: "left-leg",
    limbs: [
      ["M262 470C222 498 168 496 134 456", 18],
      ["M133 455L112 446", 16],
    ],
  },
  {
    name: "right-leg",
    limbs: [
      ["M300 470C340 498 394 496 428 456", 18],
      ["M429 455L450 446", 16],
    ],
  },
  ["M281 412C279 430 279 448 281 464", 86],
];

/** Everything that is loose points up, because the air comes from below. */
export function Falling() {
  return (
    <>
      <g className="rush">
        <Line d="M28 96V196" width={7} />
        <Line d="M62 60V122" width={7} />
        <Line d="M508 40V142" width={7} />
        <Line d="M538 118V184" width={7} />
      </g>
      <g className="tail">
        <Line d="M250 492C186 540 74 520 44 438C32 402 58 380 38 340" />
      </g>
      <Limbs parts={LIMBS} />
      <g className="left-arm">
        <OpenHand at="translate(73 274) rotate(-20)" />
      </g>
      <g className="right-arm">
        <OpenHand at="translate(489 274) rotate(20)" />
      </g>
      <Head at="translate(280 300)" tilt={-34}>
        <ShockedFace />
      </Head>
      <Cap at="translate(292 92) rotate(20)" isFlying />
    </>
  );
}

/** The floor was there a moment ago. */
function ShockedFace() {
  return (
    <>
      <g className="eyes">
        <Shape
          d="M-86 -10C-88 -40 -70 -56 -50 -55C-28 -54 -16 -36 -18 -10C-20 14 -35 25 -52 24C-71 23 -84 10 -86 -10Z"
          color="#fff"
        />
        <Dot x={-50} y={4} rx={12} color="var(--ink)" />
        <Shape
          d="M22 -12C20 -42 38 -58 58 -57C80 -56 94 -38 91 -12C89 12 74 24 58 23C38 22 24 8 22 -12Z"
          color="#fff"
        />
        <Dot x={57} y={2} rx={12} color="var(--ink)" />
      </g>
      <g className="brows">
        <Line d="M-84 -72C-72 -84 -52 -88 -36 -82" width={8} />
        <Line d="M38 -84C54 -90 76 -86 90 -72" width={8} />
      </g>
      <Dot x={4} y={32} rx={13} ry={9} color="var(--ink)" />
      <Dot x={7} y={29} rx={3.5} ry={2} />
      <Shape
        d="M-28 70C-27 50 34 48 36 69C38 92 24 106 4 106C-16 106 -30 92 -28 70Z"
        color="var(--red-dark)"
      />
      <Fill
        d="M-15 94C-6 84 15 84 24 92C19 101 12 105 4 105C-5 105 -11 101 -15 94Z"
        color="var(--red-bright)"
      />
    </>
  );
}
