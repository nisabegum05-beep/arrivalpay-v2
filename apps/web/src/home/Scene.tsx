import { useRef } from "react";
import { Magnifier } from "../drawings/Magnifier.tsx";
import { MoneyJar } from "../drawings/MoneyJar.tsx";
import { Mouse, type Pose } from "../drawings/Mouse.tsx";
import { SchoolHouse } from "../drawings/SchoolHouse.tsx";
import { FlyingMoney } from "../roles/FlyingMoney.tsx";
import { Rolling } from "../ui/Rolling.tsx";
import { Pass } from "./Pass.tsx";
import { BEFORE, PARTS } from "./story.ts";
import "./scene.css";

const CHECKERS = [0, 1, 2];
/** The parts of the story in which money moves. */
const REFUND = 2;
const REPAYMENT = 3;
const POSES: Record<number, Pose> = { [REFUND]: "cheering", [REPAYMENT]: "ok" };

/** The people of the story and the promise. Everything that it shows is also said in the text. */
export function Scene({ part }: { part: number }) {
  const { isSigned, checks, readyMoney, family } = PARTS[part]?.picture ?? BEFORE;
  const school = useRef<HTMLDivElement>(null);
  const agency = useRef<HTMLDivElement>(null);
  const home = useRef<HTMLDivElement>(null);
  return (
    <div className="scene" aria-hidden="true">
      <div className="who scene-school" ref={school}>
        <SchoolHouse hasPen={!isSigned} />
        <p>School</p>
      </div>
      <div className="who scene-checkers">
        {CHECKERS.map((checker) => (
          <Magnifier key={checker} isDone={checker < checks} />
        ))}
        <p>3 checkers</p>
      </div>
      <Pass isSigned={isSigned} isRefused={checks > 0} />
      <div className="who scene-agency" ref={agency}>
        <MoneyJar mood={part === REPAYMENT ? "happy" : "calm"} level={readyMoney / 100} />
        <p>
          Agency <Rolling value={String(readyMoney)} />
        </p>
      </div>
      <div className="who scene-family" ref={home}>
        <Mouse pose={POSES[part] ?? "waiting"} />
        <p>
          Family <Rolling value={String(family)} />
        </p>
      </div>
      <FlyingMoney from={agency} to={home} isOnItsWay={part === REFUND} />
      <FlyingMoney from={school} to={agency} isOnItsWay={part === REPAYMENT} />
    </div>
  );
}
