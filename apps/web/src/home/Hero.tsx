import { useEffect, useRef } from "react";
import { Link } from "../app/Link.tsx";
import { load } from "../app/navigation.ts";
import { Button } from "../ui/Button.tsx";
import { PaperPlane } from "../ui/PaperPlane.tsx";
import { useTravel } from "./use-travel.ts";
import { World } from "./World.tsx";
import "./hero.css";

/** After the opening, so that it does not slow it down. */
const LOAD_NEXT_AFTER_MS = 2_500;

export function Hero() {
  const land = useRef<HTMLImageElement>(null);
  const student = useRef<HTMLDivElement>(null);
  const travel = useTravel(land, student);
  useEffect(() => {
    const timer = setTimeout(() => void load("family").catch(() => undefined), LOAD_NEXT_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <section className="hero" aria-labelledby="headline">
      <Intro onStart={() => travel.go("refused")} problem={travel.trip.problem} />
      <World travel={travel} land={land} student={student} />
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

type IntroProps = { onStart: () => void; problem?: string };
function Intro({ onStart, problem }: IntroProps) {
  return (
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
        <Button onPress={onStart}>Start demo</Button>
        <p className="soft">
          No wallet needed. <Link to="/start">Or use your own</Link>. Every step is a real
          transaction on a test network.
        </p>
      </div>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}

function Underline() {
  return (
    <svg viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5 15C52 6 98 4 140 8C176 11 208 9 235 5C190 12 128 14 74 20" pathLength="1" />
    </svg>
  );
}
