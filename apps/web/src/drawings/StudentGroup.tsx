import { type CSSProperties, memo, type ReactNode } from "react";
import { Doodle } from "./Doodle.tsx";
import { JoyFace, ProudFace, SmugFace } from "./faces.tsx";
import { Dot, Fill, type Limb, Limbs, Line, Shape } from "./ink.tsx";
import { Bag, Cap, Head, OpenHand } from "./parts.tsx";
import {
  Backpack,
  Beanie,
  Books,
  Braids,
  Bun,
  Dress,
  Glasses,
  Shirt,
  Straps,
  Tuft,
} from "./wardrobe.tsx";
import "./student-group.css";

const LEGS: readonly Limb[] = [
  ["M-20 -82C-20 -54 -22 -30 -28 -8", 17],
  ["M20 -82C20 -54 24 -30 30 -8", 17],
  ["M-28 -7L-48 -1", 15],
  ["M30 -7L50 -1", 15],
];
const KICKING_LEGS: readonly Limb[] = [
  ["M-18 -90C-48 -74 -70 -56 -56 -30", 17],
  ["M-56 -29L-74 -20", 15],
  ["M20 -90C56 -84 80 -66 74 -40", 17],
  ["M74 -39L94 -36", 15],
];
const BODY: Limb = ["M0 -136C-2 -118 -2 -104 0 -90", 86];
const HEAD = "translate(0 -250)";
const SAND = "#f8e2c8";
const GREY = "#ece7e2";

type Props = { at: [x: number, y: number]; fur?: string; turn: number; children: ReactNode };
/** `turn` keeps the students from moving all at once. */
function Classmate({ at, fur, turn, children }: Props) {
  return (
    <g
      transform={`translate(${at.join(" ")})`}
      style={{ "--fur": fur, "--turn": turn } as CSSProperties}
    >
      {children}
    </g>
  );
}

/** Young people who go to a language school, a high school or a university, each with a hello. */
export const StudentGroup = memo(function StudentGroup() {
  return (
    <Doodle name="student-group" size={[1330, 770]}>
      <Classmate at={[456, 542]} fur={SAND} turn={1}>
        <WithBackpack />
      </Classmate>
      <Classmate at={[912, 542]} fur={GREY} turn={3}>
        <WithGlasses />
      </Classmate>
      <Classmate at={[234, 750]} turn={0}>
        <WithBraids />
      </Classmate>
      <Classmate at={[680, 752]} turn={2}>
        <WithSuitcase />
      </Classmate>
      <Classmate at={[1134, 750]} fur={SAND} turn={4}>
        <WithBeanie />
      </Classmate>
      <Says words="Merhaba!" at={[130, 256]} width={228} tip={[24, 86]} />
      <Says words="Dia duit!" at={[226, 82]} width={222} tip={[106, 80]} />
      <Says words="Hello!" at={[684, 66]} width={190} tip={[4, 216]} />
      <Says words="Ahoj!" at={[1114, 82]} width={172} tip={[-76, 80]} />
      <Says words="Hallo!" at={[1212, 258]} width={190} tip={[-14, 84]} />
    </Doodle>
  );
});

function WithBraids() {
  return (
    <>
      <Books at="translate(156 0)" />
      <Limbs parts={[...LEGS, ["M40 -138C76 -124 82 -98 56 -84", 21], BODY]} />
      <g className="wave">
        <Limbs parts={[["M-40 -138C-92 -118 -148 -124 -182 -154", 21]]} />
        <OpenHand at="translate(-190 -166) rotate(-24)" />
      </g>
      <Dress />
      <Head at={HEAD} cap={<Braids />}>
        <LashesFace />
      </Head>
    </>
  );
}

function WithBackpack() {
  return (
    <g className="jump">
      <Backpack />
      <JumpingBody />
      <Shirt color="var(--teal-light)" />
      <Straps />
      <Head at={HEAD} cap={<Tuft />}>
        <SmugFace />
      </Head>
    </g>
  );
}

function WithGlasses() {
  return (
    <g className="jump">
      <JumpingBody />
      <Shirt color="var(--teal-deep)" />
      <Head at={HEAD} cap={<Bun />}>
        <ReadingFace />
      </Head>
    </g>
  );
}

function JumpingBody() {
  return (
    <>
      <Limbs
        parts={[
          ...KICKING_LEGS,
          ["M-46 -138C-98 -146 -138 -180 -152 -226", 21],
          ["M46 -138C98 -146 138 -180 152 -226", 21],
          BODY,
        ]}
      />
      <OpenHand at="translate(-156 -240) rotate(-14)" />
      <OpenHand at="translate(156 -240) rotate(14)" />
    </>
  );
}

function WithSuitcase() {
  return (
    <>
      <Limbs
        parts={[
          ...LEGS,
          ["M-46 -146C-102 -138 -120 -110 -108 -96C-94 -82 -58 -82 -32 -90", 21],
          BODY,
        ]}
      />
      <g className="wave">
        <Limbs parts={[["M40 -142C92 -150 128 -178 144 -214", 21]]} />
        <OpenHand at="translate(148 -226) rotate(16)" />
      </g>
      <Bag at="translate(124 -76)" />
      <Head at={HEAD} cap={<Cap at="translate(2 -142) rotate(-6)" />}>
        <ProudFace />
      </Head>
    </>
  );
}

function WithBeanie() {
  return (
    <>
      <Limbs parts={LEGS} />
      <Limbs parts={[["M-42 -134C-80 -122 -88 -94 -56 -80", 24], BODY]} color="var(--teal)" />
      <Line d="M-32 -66L-19 -92L21 -92L34 -66" width={6} />
      <Line d="M-12 -128L-14 -106M12 -128L15 -108" width={5} color="var(--paper)" />
      <g className="wave">
        <Limbs parts={[["M42 -138C86 -146 118 -168 132 -194", 24]]} color="var(--teal)" />
        <OpenHand at="translate(140 -210) rotate(20)" />
      </g>
      <Head at={HEAD} cap={<Beanie />}>
        <JoyFace />
      </Head>
    </>
  );
}

type SaysProps = {
  words: string;
  at: [x: number, y: number];
  width: number;
  /** Where the bubble points to, seen from its middle. */
  tip: [x: number, y: number];
};
function Says({ words, at, width, tip }: SaysProps) {
  const half = width / 2;
  const tail = tip[0] * 0.55;
  return (
    <g transform={`translate(${at.join(" ")})`}>
      <Shape
        d={`M${-half} -40C${-half / 2} -48 ${half / 2} -48 ${half} -38C${half + 11} -16 ${half + 11} 16 ${half} 36C${half - 20} 40 ${tail + 40} 42 ${tail + 20} 42L${tip.join(" ")}L${tail - 14} 43C${tail - 34} 43 ${20 - half} 42 ${-half} 38C${-half - 11} 16 ${-half - 11} -18 ${-half} -40Z`}
        width={7}
      />
      <text textAnchor="middle" y={14}>
        {words}
      </text>
    </g>
  );
}

function LashesFace() {
  return (
    <>
      <g className="eyes">
        <Fill
          d="M-84 -4C-88 -34 -70 -51 -51 -50C-30 -49 -21 -30 -23 -4C-25 17 -40 26 -54 25C-71 24 -82 13 -84 -4Z"
          color="var(--ink)"
        />
        <Dot x={-46} y={-30} rx={11} ry={10} />
        <Dot x={-65} y={2} rx={6.5} />
        <Fill
          d="M30 -8C28 -36 44 -52 63 -51C84 -49 95 -32 92 -6C90 15 75 24 61 23C44 22 32 11 30 -8Z"
          color="var(--ink)"
        />
        <Dot x={70} y={-32} rx={11} ry={10} />
        <Dot x={49} y={0} rx={6.5} />
        <Line d="M-82 -24L-102 -34M-76 -40L-90 -54M90 -26L110 -36M84 -42L98 -56" width={7} />
      </g>
      <Dot x={4} y={30} rx={13} ry={9} color="var(--ink)" />
      <Dot x={7} y={27} rx={3.5} ry={2} />
      <Shape
        d="M-40 50C-14 60 26 60 50 48C50 78 28 94 4 94C-20 94 -38 78 -40 50Z"
        color="var(--red-dark)"
      />
      <Fill
        d="M-18 80C-6 70 18 70 30 80C24 90 14 94 4 94C-6 94 -14 88 -18 80Z"
        color="var(--red-bright)"
      />
    </>
  );
}

function ReadingFace() {
  return (
    <>
      <g className="eyes">
        <Fill
          d="M-78 -12C-80 -32 -68 -42 -54 -42C-40 -41 -33 -30 -34 -12C-36 4 -46 11 -56 10C-68 9 -77 0 -78 -12Z"
          color="var(--ink)"
        />
        <Dot x={-50} y={-26} rx={8} ry={7} />
        <Fill
          d="M42 -14C40 -34 52 -44 65 -44C79 -43 87 -32 86 -14C84 2 74 9 63 8C52 7 43 -2 42 -14Z"
          color="var(--ink)"
        />
        <Dot x={70} y={-28} rx={8} ry={7} />
        <Line d="M-98 -44L-114 -56M-84 -58L-94 -72M106 -46L122 -58M92 -60L102 -74" width={7} />
      </g>
      <Glasses />
      <Dot x={4} y={36} rx={13} ry={9} color="var(--ink)" />
      <Dot x={7} y={33} rx={3.5} ry={2} />
      <Line d="M-34 58C-14 78 26 78 46 54" />
      <Line d="M-42 52L-28 62" width={7} />
      <Line d="M38 48L54 58" width={7} />
    </>
  );
}
