import type { MouseEvent, RefObject } from "react";
import { Mouse } from "../drawings/Mouse.tsx";
import { NewTabLink } from "../ui/NewTabLink.tsx";
import { type Example, HELD_BACK, PAID_FIRST, QUOTE } from "./audience.ts";
import "./note.css";

type Props = { ref: RefObject<HTMLDialogElement | null> };

/** A sheet of white paper: who the students are, what a refusal does to them, and what changes. */
export function AudienceNote({ ref }: Props) {
  const close = () => ref.current?.close();
  // The dialog fills the window, so a press on itself is a press beside the paper.
  const closeBeside = (event: MouseEvent) => event.target === event.currentTarget && close();
  return (
    <dialog ref={ref} className="note-dialog" aria-labelledby="note" onClick={closeBeside}>
      <article className="note">
        <button type="button" className="note-close" aria-label="Close" onClick={close}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M9 10C17 17 24 24 32 31M31 8C24 16 16 24 8 32" />
          </svg>
        </button>
        <h2 id="note">Who this is for</h2>
        <p>Young people on their way to a school abroad, and the families who pay for it.</p>
        <div className="note-columns">
          <section>
            <h3>They pay first</h3>
            <p>The fee is due before the visa is decided. For many it is savings, or a loan.</p>
            <Examples examples={PAID_FIRST} />
          </section>
          <section>
            <h3>After a refusal, they wait</h3>
            <p>Many don't know what they will get back, or when.</p>
            <Examples examples={HELD_BACK} />
          </section>
        </div>
        <Quote />
        <WithArrivalPay />
      </article>
    </dialog>
  );
}

function Examples({ examples }: { examples: Example[] }) {
  return (
    <ul>
      {examples.map(({ country, text, mark, source, href }) => (
        <li key={href}>
          <strong>{country}</strong> <Marked text={text} mark={mark} />{" "}
          <NewTabLink href={href}>{source}</NewTabLink>
        </li>
      ))}
    </ul>
  );
}

function Marked({ text, mark }: { text: string; mark: string }) {
  const [before, after] = text.split(mark);
  return (
    <>
      {before}
      <mark>{mark}</mark>
      {after}
    </>
  );
}

function Quote() {
  return (
    <figure>
      <Mouse pose="crawling" />
      <blockquote>
        “<Marked text={QUOTE.text} mark={QUOTE.mark} />”
      </blockquote>
      <figcaption>
        {QUOTE.from}. <NewTabLink href={QUOTE.href}>{QUOTE.source}</NewTabLink>
      </figcaption>
    </figure>
  );
}

function WithArrivalPay() {
  return (
    <section className="note-change">
      <h3>With ArrivalPay, they know before the visa answer</h3>
      <ul>
        <li>The school has signed what comes back, and how long its promise holds.</li>
        <li>
          After a refusal, they are paid from the ready money, as long as it covers the refund. They
          don't wait for the school.
        </li>
        <li>The refund can pay for the next application.</li>
      </ul>
      <p className="soft">Today it works on a test network, with test money and made-up people.</p>
      <Mouse pose="thumbs-up" />
    </section>
  );
}
