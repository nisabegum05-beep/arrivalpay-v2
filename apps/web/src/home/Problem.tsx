import type { CSSProperties } from "react";
import { Mouse } from "../drawings/Mouse.tsx";
import { NewTabLink } from "../ui/NewTabLink.tsx";
import { Underlined } from "./Underlined.tsx";
import { PROBLEM } from "./words.ts";
import "./problem.css";

const REPORT = "https://www.rte.ie/news/2026/0422/1569450-english-language-schools";
/** From the refusal to the day of the report. */
const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr"];
const JANUARY = MONTHS.indexOf("Jan");

export function Problem() {
  const [title, lead, reported, missing] = PROBLEM;
  return (
    <section className="band problem" aria-labelledby="problem">
      <h2 id="problem">
        <Underlined text={title} word="before" />
      </h2>
      <p className="band-lead">{lead}</p>
      <div className="hard-way">
        <Mouse pose="crawling" />
      </div>
      <div className="wait">
        <p>{reported}</p>
        <div className="still-waiting">
          <Mouse pose="worried" />
        </div>
        <ol aria-hidden="true">
          {MONTHS.map((month, index) => (
            <li key={month} style={{ "--index": index } as CSSProperties}>
              <span>{index < JANUARY ? 2025 : 2026}</span>
              <strong>{month}</strong>
              {index === 0 && <Circle />}
              {index === MONTHS.length - 1 && <em>€2,810</em>}
            </li>
          ))}
        </ol>
        <p>{missing}</p>
      </div>
      <p className="source soft">
        Source: <NewTabLink href={REPORT}>RTÉ, 22 April 2026</NewTabLink>
      </p>
    </section>
  );
}

/** Drawn around the month by hand. */
function Circle() {
  return (
    <svg viewBox="0 0 120 70" preserveAspectRatio="none">
      <path
        d="M84 9C48 1 10 12 6 34C3 56 38 66 70 63C100 60 116 46 113 30C110 14 82 6 50 9"
        pathLength="1"
      />
    </svg>
  );
}
