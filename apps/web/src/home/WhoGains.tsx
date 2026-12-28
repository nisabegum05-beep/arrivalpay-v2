import type { ReactNode } from "react";
import { MoneyJar } from "../drawings/MoneyJar.tsx";
import { Mouse } from "../drawings/Mouse.tsx";
import { SchoolHouse } from "../drawings/SchoolHouse.tsx";
import { Underlined } from "./Underlined.tsx";
import "./who-gains.css";

const PEOPLE: { name: string; gain: string; text: string; drawing: ReactNode }[] = [
  {
    name: "The family",
    gain: "gets its refund",
    text: "Once the refusal is proven, and as long as the ready money covers it.",
    drawing: <Mouse pose="thumbs-up" />,
  },
  {
    name: "The school",
    gain: "ties up no money",
    text: "Its signed promise gives families a reason to trust it.",
    drawing: <SchoolHouse hasPen={false} />,
  },
  {
    name: "The agency",
    gain: "keeps its student",
    text: "After a refusal, the refund can pay for the next application.",
    drawing: <MoneyJar mood="happy" level={0.9} />,
  },
];

export function WhoGains() {
  return (
    <section className="band who-gains" aria-labelledby="who-gains">
      <h2 id="who-gains">
        <Underlined text="What each side gets" word="gets" />
      </h2>
      <ul>
        {PEOPLE.map(({ name, gain, text, drawing }) => (
          <li key={name}>
            <div className="gain-drawing">{drawing}</div>
            <h3>
              {name} <em>{gain}</em>
            </h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
