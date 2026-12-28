import type { RefundPromise } from "@arrivalpay/stellar";
import type { Example } from "../demo/examples.ts";
import type { CardText } from "../examples/cards.ts";
import { Stamp } from "../examples/Stamp.tsx";
import { shown } from "../ui/amount.ts";
import { dayOf } from "../ui/date.ts";
import { bars } from "./bars.ts";
import "./ticket.css";

type Props = {
  example: Example;
  promise: RefundPromise | null;
  /** What two checkers confirmed. */
  result: CardText["result"] | undefined;
};

/** The school's promise as a boarding pass. The decision comes down on it like a stamp. */
export function Ticket({ example, promise, result }: Props) {
  const lines: [name: string, value: string | undefined][] = [
    ["Country", example.office.country],
    ["Application", example.number],
    ["Last day", promise ? dayOf(promise.termEnd) : undefined],
  ];
  return (
    <article className="ticket" data-signed={promise !== null} aria-label="The school's promise">
      <div className="ticket-main">
        <p className="ticket-head">
          <span>The school's promise</span>
          <span>{promise ? "Demo school" : "Not signed yet"}</span>
        </p>
        <p className="ticket-amount">
          <strong>{promise ? shown(promise.amount) : "?"}</strong>
          <span>back to the family if the visa is refused</span>
        </p>
        <dl>
          {lines.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value ?? "…"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="ticket-stub" aria-hidden="true">
        {promise && (
          <svg viewBox="0 0 100 60" preserveAspectRatio="none">
            {bars(`${promise.family}${promise.signedAt}`).map(({ x, width }) => (
              <rect key={x} x={x} width={width} height="60" />
            ))}
          </svg>
        )}
      </div>
      {result && (
        <div className="ticket-stamp">
          <Stamp result={result} />
        </div>
      )}
    </article>
  );
}
