import type { CSSProperties } from "react";
import { Mouse } from "../drawings/Mouse.tsx";
import { NewTabLink } from "../ui/NewTabLink.tsx";
import casesMap from "./cases-map.svg";
import { CASES, CASES_MAP } from "./cases.ts";
import type { Point } from "./map.ts";
import { Underlined } from "./Underlined.tsx";
import "./cases.css";

const at = ([x, y]: Point, index: number) =>
  ({
    "--x": x / CASES_MAP.width,
    "--y": y / CASES_MAP.height,
    "--index": index,
  }) as CSSProperties;

/** The problem in other countries. Each pin is a case from the news or from an official page. */
export function Cases() {
  return (
    <section className="band cases" aria-labelledby="cases">
      <h2 id="cases">
        <Underlined text="It happens in other countries, too." word="other countries" />
      </h2>
      <p className="band-lead">
        Ireland is only one example. These are real cases from the news and official pages.
      </p>
      <div className="cases-map">
        <img src={casesMap} alt="" loading="lazy" />
        <ul>
          {CASES.map(({ country, fact, source, href, pin, card }, index) => (
            <li key={country} style={at(card, index)}>
              <Pin at={pin} card={card} />
              <div className="case-card">
                <h3>{country}</h3>
                <p>{fact}</p>
                <p className="soft">
                  <NewTabLink href={href}>{source}</NewTabLink>
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="cases-student" aria-hidden="true">
          <Mouse pose="worried" />
          <p>Ireland is only one example.</p>
        </div>
      </div>
    </section>
  );
}

/** The pin in its country, and the thread to its card. */
function Pin({ at: [x, y], card }: { at: Point; card: Point }) {
  return (
    <svg viewBox={`0 0 ${CASES_MAP.width} ${CASES_MAP.height}`} aria-hidden="true">
      <path className="thread" d={`M${x} ${y}L${card.join(" ")}`} />
      <g transform={`translate(${x} ${y})`}>
        <g className="case-pin">
          <path d="M0 0C-3 -8 -12 -14 -12 -24C-12 -31 -7 -37 0 -37C7 -37 12 -31 12 -24C12 -14 3 -8 0 0Z" />
          <circle cy="-24" r="4.6" />
        </g>
      </g>
    </svg>
  );
}
