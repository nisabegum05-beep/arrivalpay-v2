import { type PointerEvent, type RefObject, useRef, useState } from "react";
import { load, navigate } from "../app/navigation.ts";
import { NOT_LOADED } from "../app/use-start.ts";
import type { ExampleId } from "../examples/cards.ts";
import { isCalm } from "../ui/calm.ts";
import { alongRoute, MAP, placeNear, PLACES, type Point, START } from "./map.ts";

const RUN_MS = 1_250;
/** The student gets smaller on the way. Otherwise it would hide the card at the goal. */
const SIZE_AT_GOAL = 0.6;
const SNAP_MS = 320;
const STAMP_MS = 520;

export type Trip = {
  phase: "waiting" | "held" | "running" | "arrived";
  /** The example under the student, or the one it runs to. */
  to?: ExampleId;
  problem?: string;
};
export type Travel = ReturnType<typeof useTravel>;
type Place = RefObject<HTMLElement | null>;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const share = ([x, y]: Point) => ({ "--x": x / MAP.width, "--y": y / MAP.height });
const isUnderWay = ({ phase }: Trip) => phase === "running" || phase === "arrived";

/** Moves the student over the map: along the drawn way, or by hand. */
export function useTravel(land: Place, student: Place) {
  const [trip, setTrip] = useState<Trip>({ phase: "waiting" });
  const traveller = useTraveller(student);

  const enter = async (to: ExampleId) => {
    setTrip({ phase: "arrived", to });
    if (!isCalm()) await pause(STAMP_MS);
    await navigate("/family", { example: to }).catch(() => {
      setTrip({ phase: "waiting", problem: NOT_LOADED });
      traveller.put(START);
    });
  };
  const go = async (to: ExampleId) => {
    if (isUnderWay(trip)) return;
    // The next page loads while the student runs. A problem with it is shown on arrival.
    void load("family").catch(() => undefined);
    setTrip({ phase: "running", to });
    await traveller.move(alongRoute(to), RUN_MS, "cubic-bezier(0.45, 0, 0.3, 1)", SIZE_AT_GOAL);
    await enter(to);
  };
  const drop = (to: ExampleId | undefined) => {
    const { at, move } = traveller;
    if (!to) {
      setTrip({ phase: "waiting" });
      void move([at.current, START], SNAP_MS, "cubic-bezier(0.22, 1, 0.36, 1)");
      return;
    }
    void load("family").catch(() => undefined);
    const goal = [at.current, PLACES[to].at];
    void move(goal, SNAP_MS, "ease-out", SIZE_AT_GOAL).then(() => enter(to));
  };

  const handlers = useHand({ land, traveller, trip, setTrip, drop });
  return { trip, go: (to: ExampleId) => void go(to), handlers };
}

/** Where the student is on the map, and how it gets to another place. */
function useTraveller(student: Place) {
  const at = useRef<Point>(START);
  const put = (point: Point) => {
    at.current = point;
    for (const [name, value] of Object.entries(share(point)))
      student.current?.style.setProperty(name, String(value));
  };
  const move = async (points: readonly Point[], duration: number, easing: string, size = 1) => {
    if (!isCalm()) {
      const frames = points.map((point, index) => ({
        ...share(point),
        scale: 1 - (1 - size) * (index / (points.length - 1)),
      }));
      await student.current?.animate(frames, { duration, easing }).finished;
    }
    put(points.at(-1)!);
  };
  return { at, put, move };
}

type Hand = {
  land: Place;
  traveller: ReturnType<typeof useTraveller>;
  trip: Trip;
  setTrip: (trip: Trip) => void;
  /** With the example that was under the student. */
  drop: (to: ExampleId | undefined) => void;
};
/** Lets a mouse or a finger carry the student. */
function useHand({ land, traveller, trip, setTrip, drop }: Hand) {
  const grip = useRef<Point>([0, 0]);
  const pointOf = ({ clientX, clientY }: PointerEvent): Point => {
    const { left, top, width, height } = land.current!.getBoundingClientRect();
    return [((clientX - left) / width) * MAP.width, ((clientY - top) / height) * MAP.height];
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || isUnderWay(trip)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const [x, y] = pointOf(event);
    const [left, top] = traveller.at.current;
    grip.current = [left - x, top - y];
    setTrip({ phase: "held" });
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (trip.phase !== "held") return;
    const [x, y] = pointOf(event);
    traveller.put([x + grip.current[0], y + grip.current[1]]);
    const to = placeNear([x, y]) ?? cardUnder(event);
    if (to !== trip.to) setTrip({ phase: "held", to });
  };
  const onPointerUp = () => {
    if (trip.phase === "held") drop(trip.to);
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}

function cardUnder({ clientX, clientY }: PointerEvent): ExampleId | undefined {
  const found = document
    .elementsFromPoint(clientX, clientY)
    .map((element) => element.closest<HTMLElement>("[data-example]"))
    .find((card) => card !== null);
  return found?.dataset.example as ExampleId | undefined;
}
