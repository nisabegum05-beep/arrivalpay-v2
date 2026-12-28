import type { CSSProperties } from "react";
import { Mouse } from "../drawings/Mouse.tsx";
import { GOAL } from "./words.ts";
import "./goal.css";

/** Like the board in an airport. From the table in "Product story" in docs/FACTS.md. */
const BOARD: { name: string; status: "Works today" | "Next" }[] = [
  { name: "A refund after a refused visa", status: "Works today" },
  { name: "The next application, paid from the refund", status: "Works today" },
  { name: "Money from the family", status: "Works today" },
  { name: "First payments in a new city", status: "Works today" },
  { name: "Real schools, agencies and sellers", status: "Next" },
  { name: "School fees in instalments", status: "Next" },
  { name: "Local money, in and out", status: "Next" },
  { name: "New countries", status: "Next" },
];

export function Goal() {
  const [title, more] = GOAL;
  return (
    <section className="goal" aria-labelledby="goal">
      <h2 id="goal">{title}</h2>
      <p className="band-lead">{more}</p>
      <div className="board-place">
        <div className="runner">
          <Mouse pose="running" />
        </div>
        <ul className="board">
          {BOARD.map(({ name, status }, index) => (
            <li key={name} data-status={status} style={{ "--index": index } as CSSProperties}>
              <span>{name}</span> <strong>{status}</strong>
            </li>
          ))}
        </ul>
      </div>
      <p className="goal-note">
        Works today means on a test network, with test money and made-up people. Any country whose
        visa office publishes its decisions can be added.
      </p>
    </section>
  );
}
