import { memo, type ReactNode } from "react";
import { FastFace, JoyFace, ProudFace, SmugFace } from "./faces.tsx";
import { Frame, Limbs, Line } from "./ink.tsx";
import { Bag, Cap, Head, OkHand, OpenHand } from "./parts.tsx";
import "./mouse.css";

const CAP = <Cap at="translate(2 -142) rotate(-6)" />;

function Waiting() {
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
        <ProudFace />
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

export type Pose = "waiting" | "running" | "ok" | "cheering";
const POSES: Record<Pose, { size: [width: number, height: number]; drawing: ReactNode }> = {
  waiting: { size: [520, 540], drawing: <Waiting /> },
  running: { size: [660, 520], drawing: <Running /> },
  ok: { size: [560, 540], drawing: <Ok /> },
  cheering: { size: [560, 620], drawing: <Cheering /> },
};
const FRAMES = [0, 1, 2];

/** The student. Drawn three times, each with a slightly different hand, and shown in turn. */
export const Mouse = memo(function Mouse({ pose }: { pose: Pose }) {
  const { size, drawing } = POSES[pose];
  return (
    <svg className={`mouse ${pose}`} viewBox={`0 0 ${size.join(" ")}`} aria-hidden="true">
      {FRAMES.map((frame) => (
        <g key={frame} className="frame">
          <Frame value={frame}>
            <g className="body">{drawing}</g>
          </Frame>
        </g>
      ))}
    </svg>
  );
});
