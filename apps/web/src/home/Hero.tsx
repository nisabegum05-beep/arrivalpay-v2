import { useEffect, useRef } from "react";
import { load } from "../app/navigation.ts";
import { useStart } from "../app/use-start.ts";
import { Button } from "../ui/Button.tsx";
import { WalletLink } from "../wallet/WalletLink.tsx";
import { Underlined } from "./Underlined.tsx";
import { useTravel } from "./use-travel.ts";
import { whenVisible } from "./when-visible.ts";
import { World } from "./World.tsx";
import { ZeroTo25 } from "./ZeroTo25.tsx";
import "./hero.css";

/** After the opening, so that it does not slow it down. */
const GET_READY_AFTER_MS = 3_000;

export function Hero() {
  const land = useRef<HTMLImageElement>(null);
  const student = useRef<HTMLDivElement>(null);
  const travel = useTravel(land, student);
  const { start, problem } = useStart();
  useEffect(() => whenVisible(GET_READY_AFTER_MS, getReady), []);
  return (
    <section className="hero" aria-labelledby="headline">
      <Intro
        onStart={() => travel.go("refused")}
        onPlay={() => start({ example: "refused", isPlayed: true })}
        problem={travel.trip.problem ?? problem}
      />
      <World travel={travel} land={land} student={student} />
      <ZeroTo25 />
    </section>
  );
}

/** The network code comes with the page of the family, and not with this one. */
const getReady = () =>
  void load("family")
    .then((family) => family.getReady?.())
    .catch(() => undefined);

type IntroProps = { onStart: () => void; onPlay: () => void; problem?: string };
function Intro({ onStart, onPlay, problem }: IntroProps) {
  return (
    <div className="intro">
      <h1 id="headline">
        <span className="rise question">Visa refused?</span>
        <span className="rise">Get your</span>
        <span className="rise">refund</span>
        <span className="rise">
          <Underlined text="today" word="today" />
        </span>
      </h1>
      <p className="lead rise">
        The school signs its refund promise up front. If the visa is refused, the family is paid
        from money the education agency keeps ready, as long as it covers the refund.
      </p>
      <div className="start rise">
        <Button onPress={onStart}>Start demo</Button>
        <Button kind="second" onPress={onPlay}>
          Play it for me
        </Button>
        <p className="soft">
          No wallet needed. Every step is a real transaction on a test network.
        </p>
        <WalletLink />
      </div>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
