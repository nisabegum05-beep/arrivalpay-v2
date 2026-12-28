import { type PointerEvent, type RefObject, useRef, useState } from "react";
import { load, navigate } from "../app/navigation.ts";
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

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const share = ([x, y]: Point) => ({ "--x": x / MAP.width, "--y": y / MAP.height });

/** Moves the student over the map: along the drawn way, or by hand. */
export function useTravel(
  land: RefObject<HTMLElement | null>,
  student: RefObject<HTMLElement | null>,
) {
  const [trip, setTrip] = useState<Trip>({ phase: "waiting" });
  const position = useRef<Point>(START);
  const grip = useRef<Point>([0, 0]);
  const isUnderWay = trip.phase === "running" || trip.phase === "arrived";

  const put = (point: Point) => {
    position.current = point;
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

  const enter = async (to: ExampleId) => {
    setTrip({ phase: "arrived", to });
    if (!isCalm()) await pause(STAMP_MS);
    await navigate("/family", to).catch(() => {
      setTrip({
        phase: "waiting",
        problem: "The next page could not be loaded. Check your connection and try again.",
      });
      put(START);
    });
  };
  const go = async (to: ExampleId) => {
    if (isUnderWay) return;
    // The next page loads while the student runs. A problem with it is shown on arrival.
    void load("family").catch(() => undefined);
    setTrip({ phase: "running", to });
    await move(alongRoute(to), RUN_MS, "cubic-bezier(0.45, 0, 0.3, 1)", SIZE_AT_GOAL);
    await enter(to);
  };

  const pointOf = ({ clientX, clientY }: PointerEvent): Point => {
    const { left, top, width, height } = land.current!.getBoundingClientRect();
    return [((clientX - left) / width) * MAP.width, ((clientY - top) / height) * MAP.height];
  };
  const hold = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || isUnderWay) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const [x, y] = pointOf(event);
    grip.current = [position.current[0] - x, position.current[1] - y];
    setTrip({ phase: "held" });
  };
  const drag = (event: PointerEvent<HTMLElement>) => {
    if (trip.phase !== "held") return;
    const [x, y] = pointOf(event);
    put([x + grip.current[0], y + grip.current[1]]);
    const to = placeNear([x, y]) ?? cardUnder(event);
    if (to !== trip.to) setTrip({ phase: "held", to });
  };
  const drop = () => {
    if (trip.phase !== "held") return;
    const { to } = trip;
    if (!to) {
      setTrip({ phase: "waiting" });
      void move([position.current, START], SNAP_MS, "cubic-bezier(0.22, 1, 0.36, 1)");
      return;
    }
    void load("family").catch(() => undefined);
    const goal = [position.current, PLACES[to].at];
    void move(goal, SNAP_MS, "ease-out", SIZE_AT_GOAL).then(() => enter(to));
  };

  return {
    trip,
    go: (to: ExampleId) => void go(to),
    handlers: {
      onPointerDown: hold,
      onPointerMove: drag,
      onPointerUp: drop,
      onPointerCancel: drop,
    },
  };
}

function cardUnder({ clientX, clientY }: PointerEvent): ExampleId | undefined {
  const found = document
    .elementsFromPoint(clientX, clientY)
    .map((element) => element.closest<HTMLElement>("[data-example]"))
    .find((card) => card !== null);
  return found?.dataset.example as ExampleId | undefined;
}
