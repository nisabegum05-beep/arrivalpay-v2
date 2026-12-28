import { memo, type ReactNode } from "react";
import { Crawling } from "./Crawling.tsx";
import { Doodle } from "./Doodle.tsx";
import { FastFace, JoyFace, ProudFace, SmugFace, WorriedFace } from "./faces.tsx";
import { Falling } from "./Falling.tsx";
import { Limbs, Line, type Moving } from "./ink.tsx";
import { Bag, Cap, Head, OkHand, OpenHand } from "./parts.tsx";
import { ThumbsUp } from "./ThumbsUp.tsx";
import "./mouse.css";
import "./falling.css";

const CAP = <Cap at="translate(2 -142) rotate(-6)" />;

function Waiting({ face }: { face: ReactNode }) {
  return (
    <>
      <g className="tail">
        <Line d="M272 420C332 444 378 420 370 378C364 352 390 340 408 352" />
      </g>
      <Limbs
        parts={[
          ["M226 396C226 424 224 448 218 470", 17],
          ["M266 396C266 424 270 448 276 470", 17],
          { name: "tapping-foot", limbs: [["M276 471L296 477", 15]] },
          ["M218 471L198 477", 15],
          ["M200 330C142 340 124 368 138 382C152 396 188 396 214 388", 21],
          ["M292 330C348 338 368 364 354 380C340 396 304 396 278 388", 21],
          ["M246 342C244 360 244 374 246 388", 86],
        ]}
      />
      <Head at="translate(246 228)" cap={CAP}>
        {face}
      </Head>
      <Bag at="translate(436 404)" />
    </>
  );
}

function Ok() {
  return (
    <>
      <g className="tail">
        <Line d="M206 422C152 440 112 420 116 382C118 356 96 344 80 356" />
      </g>
      <Limbs
        parts={[
          ["M212 396C212 424 210 448 204 470", 17],
          ["M252 396C252 424 256 448 262 470", 17],
          ["M204 471L184 477", 15],
          ["M262 471L282 477", 15],
          ["M188 330C136 342 118 368 132 382C146 396 178 396 200 388", 21],
          ["M274 344C314 380 374 388 410 362", 22],
          ["M232 342C230 360 230 374 232 388", 86],
        ]}
      />
      <OkHand at="translate(410 314) rotate(4)" />
      <Head at="translate(230 228) rotate(-3)" cap={CAP}>
        <SmugFace />
      </Head>
    </>
  );
}

function Cheering() {
  return (
    <>
      <g className="tail">
        <Line d="M254 464C194 486 150 464 152 426C152 400 128 392 110 404" />
      </g>
      <Limbs
        parts={[
          {
            name: "left-kick",
            limbs: [
              ["M262 436C232 452 210 470 224 496", 17],
              ["M224 497L206 506", 15],
            ],
          },
          {
            name: "right-kick",
            limbs: [
              ["M300 436C336 442 360 460 354 486", 17],
              ["M354 487L374 490", 15],
            ],
          },
          ["M234 384C176 378 128 340 110 286", 21],
          ["M328 384C386 378 432 340 450 286", 21],
          ["M280 390C278 406 278 418 280 430", 86],
        ]}
      />
      <OpenHand at="translate(107 272) rotate(-14)" />
      <OpenHand at="translate(453 272) rotate(14)" />
      <Head at="translate(280 276)">
        <JoyFace />
      </Head>
      <Cap at="translate(270 62) rotate(-13)" />
    </>
  );
}

const RUNNING_LEGS: readonly Moving[] = [
  {
    name: "back-leg",
    limbs: [
      ["M308 384C264 404 224 412 184 446", 18],
      ["M184 447L170 468", 16],
    ],
  },
  {
    name: "front-leg",
    limbs: [
      ["M326 384C368 410 414 414 458 412", 18],
      ["M459 412L480 400", 16],
    ],
  },
];

function Running() {
  return (
    <>
      <g className="rush">
        <Line d="M34 176H122" width={7} />
        <Line d="M8 212H70" width={7} />
        <Line d="M62 142H112" width={7} />
      </g>
      <g className="tail">
        <Line d="M272 366C224 384 184 352 142 368C110 380 86 364 64 374" />
      </g>
      <g className="back-arm">
        <Bag at="translate(146 278) rotate(97)" />
        <Limbs parts={[["M310 322C262 324 218 312 178 286", 21]]} />
      </g>
      <Limbs
        parts={[
          ...RUNNING_LEGS,
          ["M322 338C318 354 314 366 310 374", 82],
          ["M358 340C408 368 466 364 508 334", 21],
        ]}
      />
      <OpenHand at="translate(520 326) rotate(70)" />
      <Head
        at="translate(418 230) rotate(7)"
        tilt={-20}
        cap={<Cap at="translate(-18 -146) rotate(-15)" isFlying />}
      >
        <FastFace />
      </Head>
    </>
  );
}

export type Pose =
  "waiting" | "worried" | "crawling" | "running" | "ok" | "thumbs-up" | "cheering" | "falling";
type Drawing = {
  size: [width: number, height: number];
  drawing: ReactNode;
  /** Another pose whose motion it has, too. */
  moves?: Pose;
};
const POSES: Record<Pose, Drawing> = {
  waiting: { size: [520, 540], drawing: <Waiting face={<ProudFace />} /> },
  worried: { size: [520, 540], drawing: <Waiting face={<WorriedFace />} />, moves: "waiting" },
  crawling: { size: [830, 510], drawing: <Crawling /> },
  running: { size: [660, 520], drawing: <Running /> },
  ok: { size: [560, 540], drawing: <Ok /> },
  "thumbs-up": { size: [660, 600], drawing: <ThumbsUp /> },
  cheering: { size: [560, 620], drawing: <Cheering /> },
  falling: { size: [560, 560], drawing: <Falling /> },
};

/** The student. */
export const Mouse = memo(function Mouse({ pose }: { pose: Pose }) {
  const { size, drawing, moves = pose } = POSES[pose];
  return (
    <Doodle name={moves} size={size}>
      {drawing}
    </Doodle>
  );
});
