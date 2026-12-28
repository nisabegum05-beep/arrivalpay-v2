import { type CSSProperties, useEffect, useRef } from "react";
import { load } from "../app/navigation.ts";
import { EXAMPLE_IDS, type ExampleId } from "../examples/cards.ts";
import { ExampleCard } from "../examples/ExampleCard.tsx";
import { Mouse, type Pose } from "../mouse/Mouse.tsx";
import { Button } from "../ui/Button.tsx";
import { PaperPlane } from "../ui/PaperPlane.tsx";
import { MAP, PLACES, type Point, routePath, START } from "./map.ts";
import { type Trip, useTravel } from "./use-travel.ts";
import worldMap from "./world-map.svg";
import "./hero.css";

const POSES: Record<Trip["phase"], Pose> = {
  waiting: "waiting",
  held: "running",
  running: "running",
  arrived: "ok",
};
/** After the opening, so that it does not slow it down. */
const LOAD_NEXT_AFTER_MS = 2_500;
const at = ([x, y]: Point) => ({ "--x": x / MAP.width, "--y": y / MAP.height }) as CSSProperties;

export function Hero() {
  const land = useRef<HTMLImageElement>(null);
  const student = useRef<HTMLDivElement>(null);
  const { trip, go, handlers } = useTravel(land, student);
  useEffect(() => {
    const timer = setTimeout(() => void load("family").catch(() => undefined), LOAD_NEXT_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <section className="hero" aria-labelledby="headline">
      <div className="intro">
        <h1 id="headline">
          <span className="rise">Get your</span>
          <span className="rise">refund</span>
          <span className="rise">
            <span className="today">
              today
              <Underline />
            </span>
          </span>
        </h1>
        <p className="lead rise">
          The school signs its refund promise up front. If the visa is refused, the family is paid
          from money the education agency keeps ready, as long as it covers the refund.
        </p>
        <div className="start rise">
          <Button onPress={() => go("refused")}>Start demo</Button>
          <p className="soft">
            No wallet needed. Every step is a real transaction on a test network.
          </p>
        </div>
        {trip.problem && <p role="alert">{trip.problem}</p>}
      </div>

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

      <p className="zero-to-25 card rise">
        <span className="numbers">
          0 <PaperPlane /> 25
        </span>
        What the family has before and after one press of a button.
      </p>

      <p className="scope soft rise">
        For students moving abroad for language school, high school or university. Ireland and
        Czechia are our first two examples.
      </p>
    </section>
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

function Underline() {
  return (
    <svg viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5 15C52 6 98 4 140 8C176 11 208 9 235 5C190 12 128 14 74 20" pathLength="1" />
    </svg>
  );
}
