import { type PointerEvent, type RefObject, useRef, useState } from "react";
import { PaperPlane } from "../ui/PaperPlane.tsx";
import { FRAME_MS, glide, type Moment, NOSE, type Point } from "./glide.ts";
import { addMark, type Mark, pushOf } from "./push.ts";
import "./plane-to-throw.css";

/** Without a throw it takes off where its nose points. */
const TAKE_OFF: Point = { x: Math.cos(NOSE), y: Math.sin(NOSE) };
/** One dash of the line behind the plane for so many pictures of the flight. */
const PICTURES_PER_DASH = 3;

type Place = RefObject<HTMLElement | null>;
type Flight = { id: number; home: Point; moments: Moment[] };
type Props = { onLanding: () => void };

/** The plane between the two numbers. It can be thrown, and caught again in the air. */
export function PlaneToThrow({ onLanding }: Props) {
  const home = useRef<HTMLSpanElement>(null);
  const plane = useRef<HTMLButtonElement>(null);
  const { isAway, flight, fly, stop } = useFlight(home, plane, onLanding);
  const hand = useHand(home, plane, { fly, stop });
  return (
    <span className="plane-place" ref={home} data-away={isAway}>
      {flight && <Trail key={flight.id} {...flight} />}
      <button
        type="button"
        ref={plane}
        aria-label="Throw the paper plane"
        // Of the keyboard. A mouse or a finger has already thrown it when it lets go.
        onClick={(event) => event.detail === 0 && fly(TAKE_OFF)}
        {...hand}
      >
        <PaperPlane />
      </button>
      <span className="hint" aria-hidden="true">
        Throw me
      </span>
      <span className="still-plane">
        <PaperPlane />
      </span>
    </span>
  );
}

/** All of the way is worked out first. Then the browser plays it. */
function useFlight(home: Place, plane: Place, onLanding: () => void) {
  const [isAway, setAway] = useState(false);
  const [flight, setFlight] = useState<Flight>();
  const inTheAir = useRef<Animation>(undefined);

  const fly = (push: Point) => {
    const goal = middleOf(home);
    const area = { width: innerWidth, height: innerHeight };
    const moments = glide({ from: middleOf(plane), push, home: goal, area });
    const frames = moments.map((moment) => ({ transform: pose(moment, goal) }));
    inTheAir.current?.cancel();
    inTheAir.current = plane.current!.animate(frames, moments.length * FRAME_MS);
    inTheAir.current.onfinish = () => {
      setAway(false);
      onLanding();
    };
    plane.current!.style.transform = "";
    setAway(true);
    setFlight((last) => ({ id: (last?.id ?? 0) + 1, home: goal, moments }));
  };
  const stop = () => {
    inTheAir.current?.cancel();
    setAway(true);
    setFlight(undefined);
  };
  return { isAway, flight, fly, stop };
}

type Hands = Pick<ReturnType<typeof useFlight>, "fly" | "stop">;
/** Lets a mouse or a finger take the plane, also out of the air, and throw it. */
function useHand(home: Place, plane: Place, { fly, stop }: Hands) {
  const grip = useRef<{ offset: Point; marks: Mark[] }>(undefined);

  const onPointerMove = ({ clientX: x, clientY: y, timeStamp: time }: PointerEvent) => {
    if (!grip.current) return;
    const { offset, marks } = grip.current;
    const { x: homeX, y: homeY } = middleOf(home);
    plane.current!.style.transform = `translate(${x + offset.x - homeX}px, ${y + offset.y - homeY}px)`;
    grip.current.marks = addMark(marks, { x, y, time });
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = middleOf(plane);
    grip.current = { offset: { x: x - event.clientX, y: y - event.clientY }, marks: [] };
    onPointerMove(event);
    stop();
  };
  const onPointerUp = ({ timeStamp }: PointerEvent) => {
    if (!grip.current) return;
    const push = pushOf(grip.current.marks, timeStamp);
    grip.current = undefined;
    fly(push ?? TAKE_OFF);
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}

function middleOf(place: Place): Point {
  const { left, top, width, height } = place.current!.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/** Seen from its place, so that it finds back when the page is scrolled meanwhile. */
const seenFrom = (home: Point, { x, y, angle }: Moment) =>
  `translate(${x - home.x}px, ${y - home.y}px) rotate(${angle}rad)`;
/** The last turn brings the nose of the drawing to the right, where the angles are counted from. */
const pose = (moment: Moment, home: Point) =>
  `${seenFrom(home, moment)} scaleY(${moment.roll}) rotate(${-NOSE}rad)`;

/** A dashed line that appears behind the plane and fades. */
function Trail({ home, moments }: Flight) {
  return moments.map(
    (moment, index) =>
      index % PICTURES_PER_DASH === 1 && (
        <i
          key={index}
          style={{ transform: seenFrom(home, moment), animationDelay: `${index * FRAME_MS}ms` }}
        />
      ),
  );
}
