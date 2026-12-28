import type { RefundPromise } from "@arrivalpay/stellar";
import { type Example, hasShortTimes } from "../demo/examples.ts";
import type { Facts } from "../demo/facts.ts";
import type { CardText } from "../examples/cards.ts";
import { Stamp } from "../examples/Stamp.tsx";
import { shown } from "../ui/amount.ts";
import { dayOf, momentOf } from "../ui/date.ts";
import { bars } from "./bars.ts";
import "./ticket.css";

type Props = {
  example: Example;
  promise: RefundPromise | null;
  /** What it says while nobody has signed it. */
  asked: Facts["asked"];
  /** What two checkers confirmed. */
  result: CardText["result"] | undefined;
  /** The school must see whose account it promises the money to, and someone with a wallet that it is theirs. */
  showsAccount?: boolean;
};

/** The school's promise as a boarding pass. The decision comes down on it like a stamp. */
export function Ticket({ example, promise, asked, result, showsAccount = false }: Props) {
  const { family, amount, termEnd } = promise ?? asked;
  return (
    <article
      className="ticket later"
      data-signed={promise !== null}
      aria-label="The school's promise"
    >
      <div className="ticket-main">
        <p className="ticket-head">
          <span>The school's promise</span>
          <span>{promise ? "Demo school" : "Not signed yet"}</span>
        </p>
        <p className="ticket-amount">
          <strong>{shown(amount)}</strong>
          <span>back to the family if the visa is refused</span>
        </p>
        <Lines example={example} termEnd={termEnd} account={showsAccount ? family : undefined} />
      </div>
      <div className="ticket-stub" aria-hidden="true">
        {promise ? <Bars text={`${family}${promise.signedAt}`} /> : <SignHere />}
      </div>
      {result && (
        <div className="ticket-stamp">
          <Stamp word={result} />
        </div>
      )}
    </article>
  );
}

type LinesProps = { example: Example; termEnd: number; account: string | undefined };
function Lines({ example, termEnd, account }: LinesProps) {
  const lines: [name: string, value: string][] = [
    ["Country", example.office.country],
    ["Application", example.number],
    hasShortTimes(example) ? ["Ends", momentOf(termEnd)] : ["Last day", dayOf(termEnd)],
  ];
  return (
    <dl>
      {lines.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      {account && (
        <div className="ticket-account">
          <dt>Account of the family</dt>
          <dd className="address">{account}</dd>
        </div>
      )}
    </dl>
  );
}

/** The empty line for the signature of the school. */
function SignHere() {
  return (
    <svg className="sign-here" viewBox="0 0 100 60">
      <path d="M10 34L18 44M18 34L10 44M26 44H92" />
    </svg>
  );
}

function Bars({ text }: { text: string }) {
  return (
    <svg viewBox="0 0 100 60" preserveAspectRatio="none">
      {bars(text).map(({ x, width }) => (
        <rect key={x} x={x} width={width} height="60" />
      ))}
    </svg>
  );
}
