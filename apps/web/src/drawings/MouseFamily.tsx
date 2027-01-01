import { type CSSProperties, memo, type ReactNode } from "react";
import { Doodle } from "./Doodle.tsx";
import { JoyFace, WorriedFace } from "./faces.tsx";
import { type Limb, Limbs } from "./ink.tsx";
import { Bag, Cap, Head, OpenHand } from "./parts.tsx";
import { Bun, Dress, Glasses, Shirt, Tuft } from "./wardrobe.tsx";
import "./mouse-family.css";

/** Everybody stands at 0, with the left side of the father on the outside. */
const LEGS: readonly Limb[] = [
  ["M-20 -84C-21 -56 -22 -32 -27 -9", 17],
  ["M20 -84C21 -56 23 -32 28 -9", 17],
  ["M-27 -8L-47 -2", 15],
  ["M28 -8L48 -2", 15],
];
const TRUNK: Limb = ["M0 -136C-2 -118 -2 -104 0 -90", 86];
const HAND_ON_HEART: Limb = ["M-46 -147C-104 -137 -122 -109 -108 -95C-94 -81 -58 -81 -32 -89", 21];
const ARM_UP: Limb = ["M-46 -138C-98 -146 -138 -180 -152 -226", 21];
const OTHER_ARM_UP: Limb = ["M46 -138C98 -146 138 -180 152 -226", 21];
/** Around the child, who stands in front of it. */
const AROUND_THE_CHILD: Limb = ["M44 -140C80 -136 112 -122 136 -100", 21];
const AT_THE_SUITCASE: Limb = ["M44 -142C84 -142 112 -130 118 -108", 21];
const HEAD = "translate(0 -250)";

type Props = { isPaid: boolean };

/** A mother, a father and a student with a suitcase: before the refund, and when it is there. */
export const MouseFamily = memo(function MouseFamily({ isPaid }: Props) {
  const face = isPaid ? <JoyFace /> : <WorriedFace />;
  return (
    <Doodle name="mouse-family" size={[880, 560]}>
      <Member at="translate(188 540)" fur="#ece7e2" turn={0}>
        <Parent isPaid={isPaid} />
        <Shirt color="var(--teal-deep)" />
        <Head at={HEAD} cap={<Tuft />}>
          {face}
          <Glasses />
        </Head>
      </Member>
      <Member at="translate(692 540)" fur="#f8e2c8" turn={2}>
        <g transform="scale(-1 1)">
          <Parent isPaid={isPaid} />
        </g>
        <Dress />
        <Head at={HEAD} cap={<Bun />}>
          {face}
        </Head>
      </Member>
      <Member at="translate(430 548) scale(0.76)" turn={1}>
        <Limbs
          parts={[
            ...LEGS,
            ...(isPaid ? [ARM_UP, OTHER_ARM_UP] : [HAND_ON_HEART, AT_THE_SUITCASE]),
            TRUNK,
          ]}
        />
        {isPaid && <OpenHand at="translate(-156 -240) rotate(-14)" />}
        {isPaid && <OpenHand at="translate(156 -240) rotate(14)" />}
        <Head at={HEAD} cap={<Cap at="translate(2 -142) rotate(-6)" />}>
          {face}
        </Head>
      </Member>
      <Bag at="translate(528 486) scale(0.8)" />
    </Doodle>
  );
});

type MemberProps = { at: string; fur?: string; turn: number; children: ReactNode };
/** `turn` keeps the three from moving all at once. */
function Member({ at, fur, turn, children }: MemberProps) {
  return (
    <g transform={at} style={{ "--fur": fur, "--turn": turn } as CSSProperties}>
      <g className="member">{children}</g>
    </g>
  );
}

function Parent({ isPaid }: Props) {
  return (
    <>
      <Limbs parts={[...LEGS, AROUND_THE_CHILD, isPaid ? ARM_UP : HAND_ON_HEART, TRUNK]} />
      {isPaid && <OpenHand at="translate(-156 -240) rotate(-14)" />}
    </>
  );
}
