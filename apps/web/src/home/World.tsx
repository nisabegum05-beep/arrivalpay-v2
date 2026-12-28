import type { CSSProperties, RefObject } from "react";
import { EXAMPLE_IDS, type ExampleId } from "../examples/cards.ts";
import { ExampleCard } from "../examples/ExampleCard.tsx";
import { Mouse, type Pose } from "../drawings/Mouse.tsx";
import { MAP, PLACES, type Point, routePath, START } from "./map.ts";
import type { Travel, Trip } from "./use-travel.ts";
import worldMap from "./world-map.svg";
import "./world.css";
import "./traveller.css";

const POSES: Record<Trip["phase"], Pose> = {
  waiting: "waiting",
  held: "running",
  running: "running",
  arrived: "ok",
};
const at = ([x, y]: Point) => ({ "--x": x / MAP.width, "--y": y / MAP.height }) as CSSProperties;

type Props = {
  travel: Travel;
  land: RefObject<HTMLImageElement | null>;
  student: RefObject<HTMLDivElement | null>;
};

/** The map with the two examples, and the student who can run or be carried to them. */
export function World({ travel: { trip, go, handlers }, land, student }: Props) {
  return (
    <div className="world">
      <div className="sea">
        <img ref={land} src={worldMap} alt="" draggable="false" />
        <Routes to={trip.to} onPick={go} />
      </div>
      {EXAMPLE_IDS.map((id) => (
        <div key={id} className={`sign ${id}`} style={at(PLACES[id].at)}>
          <ExampleCard
            id={id}
            onPick={() => go(id)}
            isLit={trip.to === id}
            isPicked={trip.phase === "arrived" && trip.to === id}
          />
        </div>
      ))}
      <div
        ref={student}
        className="student traveller"
        data-phase={trip.phase}
        style={at(START)}
        {...handlers}
      >
        <Mouse pose={POSES[trip.phase]} />
        <span className="hint" aria-hidden="true">
          Drag me onto a country
        </span>
      </div>
    </div>
  );
}

type RoutesProps = { to?: ExampleId; onPick: (id: ExampleId) => void };

/** The countries can be pressed, too. For the keyboard and for screen readers there are the cards. */
function Routes({ to, onPick }: RoutesProps) {
  return (
    <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true">
      {EXAMPLE_IDS.map((id) => (
        <g key={id} className="route" data-lit={to === id}>
          <path className="way" d={routePath(id)} />
          <path className="country" d={PLACES[id].outline} />
          <circle className="ring" cx={PLACES[id].at[0]} cy={PLACES[id].at[1]} r="13" />
          <circle
            className="touch"
            cx={PLACES[id].at[0]}
            cy={PLACES[id].at[1]}
            r="36"
            onClick={() => onPick(id)}
          />
        </g>
      ))}
    </svg>
  );
}
