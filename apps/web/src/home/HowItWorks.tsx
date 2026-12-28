import { useRef } from "react";
import { FallingStudent } from "./FallingStudent.tsx";
import { Scene } from "./Scene.tsx";
import { PARTS } from "./story.ts";
import { Underlined } from "./Underlined.tsx";
import { useMiddle } from "./use-middle.ts";
import { SOLUTION } from "./words.ts";
import "./how-it-works.css";

/** The solution, then its four parts. The picture stays and changes with the part that is read. */
export function HowItWorks() {
  const parts = useRef<HTMLOListElement>(null);
  const current = useMiddle(parts);
  const [title, ...more] = SOLUTION;
  return (
    <section className="how" aria-labelledby="solution">
      <div className="band">
        <h2 id="solution">
          <Underlined text={title} word="promise" />
        </h2>
        <p className="band-lead">{more.join(" ")}</p>
      </div>
      <div className="how-columns">
        <ol className="parts" ref={parts}>
          {PARTS.map(({ title, text }, index) => (
            <li key={title} data-current={index === current}>
              <span className="part-number" aria-hidden="true">
                {index + 1}
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
              {index < PARTS.length - 1 && <FallingStudent />}
            </li>
          ))}
        </ol>
        <Scene part={current} />
      </div>
    </section>
  );
}
