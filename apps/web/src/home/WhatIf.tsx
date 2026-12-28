import type { ReactNode } from "react";
import type { DemoId } from "../examples/cards.ts";
import { Stamp } from "../examples/Stamp.tsx";
import { Button } from "../ui/Button.tsx";
import { WHAT_STAYS } from "../ui/what-stays.ts";
import { useStart } from "../app/use-start.ts";
import { Counting } from "./Counting.tsx";
import { Underlined } from "./Underlined.tsx";
import "./what-if.css";

type Case = {
  /** Goes on after "What if". */
  title: string;
  text: string;
  picture: ReactNode;
  /** The example that shows it. */
  start?: DemoId;
  note?: string;
};

const CASES: Case[] = [
  {
    title: "the visa is approved?",
    text: "The promise closes, and no money moves. The first days come next: the family sends money, and the student pays for a ticket and a SIM card.",
    picture: <Stamp word="Approved" />,
    start: "approved",
  },
  {
    title: "the ready money is too low?",
    text: "The refusal is recorded, and the school owes the family. The family can get its refund when the agency has added enough.",
    picture: (
      <strong className="figure">
        <Counting>10</Counting>
        <small> of 25</small>
      </strong>
    ),
    start: "too-low",
  },
  {
    title: "the school pays the agency late?",
    text: "Seven days are without a fee. After that, 1 % is added.",
    picture: (
      <strong className="figure">
        <Counting fixed="25.">25.25</Counting>
      </strong>
    ),
    start: "late",
    note: "Short time limits",
  },
  {
    title: "the application is not on the list?",
    text: "That is not a refusal. The promise stays open, and a later list can have the decision.",
    picture: <MissingRow />,
  },
  {
    title: "the agency wants its money back?",
    text: `It has to announce that 21 days before. ${WHAT_STAYS}`,
    picture: (
      <strong className="figure">
        <Counting>21</Counting> days
      </strong>
    ),
  },
];

export function WhatIf() {
  const { start, problem } = useStart();
  return (
    <section className="what-if" aria-labelledby="what-if">
      <h2 id="what-if">
        <Underlined text="What if…" word="if…" />
      </h2>
      {problem && <p role="alert">{problem}</p>}
      <ul>
        {CASES.map((shown) => (
          <CaseCard key={shown.title} {...shown} onStart={(example) => start({ example })} />
        ))}
      </ul>
    </section>
  );
}

type CardProps = Case & { onStart: (id: DemoId) => void };
function CaseCard({ title, text, picture, start, note, onStart }: CardProps) {
  return (
    <li className="card">
      <div className="case-picture" aria-hidden="true">
        {picture}
      </div>
      <h3>…{title}</h3>
      <p>{text}</p>
      {start && (
        <div className="case-start" data-start={start}>
          <Button kind="small" onPress={() => onStart(start)}>
            Try it<span className="visually-hidden">: {title.replace("?", "")}</span>
          </Button>
          {note && <span className="soft">{note}</span>}
        </div>
      )}
    </li>
  );
}

/** A list with an empty place where the application would be. */
function MissingRow() {
  return (
    <svg className="missing-row" viewBox="0 0 170 78">
      <path d="M12 14H122M140 14H158" />
      <path d="M12 66H108M140 66H158" />
      <rect x="6" y="28" width="158" height="24" rx="6" />
    </svg>
  );
}
