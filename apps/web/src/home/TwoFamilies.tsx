import { type CSSProperties, type ReactNode, type RefObject, useRef, useState } from "react";
import { MouseFamily } from "../drawings/MouseFamily.tsx";
import { Purse } from "../drawings/Purse.tsx";
import { NewTabLink } from "../ui/NewTabLink.tsx";
import { PaperPlane } from "../ui/PaperPlane.tsx";
import { Rolling } from "../ui/Rolling.tsx";
import { transactionPage } from "./proofs.ts";
import { Underlined } from "./Underlined.tsx";
import { useSeen } from "./use-seen.ts";
import "./two-families.css";

const REPORT = "https://www.rte.ie/news/2026/0422/1569450-english-language-schools";
const REFUND = transactionPage("25c9c29fd8099714a1fb566b02142e4417dcc434ba71c8aa093781b3c26797a7");
/** From June 2025, when the refusal was reported, to April 2026. */
const MONTHS = Array.from({ length: 11 }, (_, index) => new Date(Date.UTC(2025, 5 + index)));

/** What happened to a real student, beside what our demo does. Each side says which one it is. */
export function TwoFamilies() {
  return (
    <section className="band two-families" aria-labelledby="two-families">
      <h2 id="two-families">
        <Underlined text="Two families, one refusal" word="one refusal" />
      </h2>
      <ul>
        <RealCase />
        <OurDemo />
      </ul>
      <p>
        The first is a real case. The second is our demo with test money, and it needs a published
        list and enough ready money.
      </p>
    </section>
  );
}

function RealCase() {
  const scene = useRef<HTMLDivElement>(null);
  const isSeen = useSeenOnce(scene);
  return (
    <li className="card">
      <h3>A real case in Ireland</h3>
      <div
        className="family-scene"
        role="img"
        aria-label="A mouse family of three waits next to a calendar. Its wallet is empty."
        data-seen={isSeen}
        ref={scene}
      >
        <MouseFamily isPaid={false} />
        <Calendar />
        <Wallet>
          <em>€2,810</em>
        </Wallet>
      </div>
      <p>
        Refusal reported in June 2025. On 22 April 2026, the €2,810 had not arrived, although the
        school said that it had been sent.
      </p>
      <p>
        Source: <NewTabLink href={REPORT}>RTÉ, 22 April 2026</NewTabLink>
      </p>
    </li>
  );
}

function OurDemo() {
  const scene = useRef<HTMLDivElement>(null);
  const isSeen = useSeenOnce(scene);
  return (
    <li className="card our-demo">
      <h3>With ArrivalPay, on the test network</h3>
      <div
        className="family-scene"
        role="img"
        aria-label="The same family cheers. Its wallet holds 25 test dollars."
        data-seen={isSeen}
        ref={scene}
      >
        <MouseFamily isPaid={isSeen} />
        <PaperPlane />
        <Wallet>
          <strong>
            <Rolling value={isSeen ? "25" : "00"} />
          </strong>
          test dollars
        </Wallet>
      </div>
      <p>The refund arrived 5.7 seconds after the second check of the visa list.</p>
      <p>
        <NewTabLink href={REFUND}>See the refund on Stellar</NewTabLink>
      </p>
    </li>
  );
}

/** Its sheets leave one after the other, and the family still waits. */
function Calendar() {
  return (
    <span className="calendar">
      {MONTHS.map((month, index) => (
        <span key={index} style={{ "--index": index } as CSSProperties}>
          {month.getUTCFullYear()}
          <b>{month.toLocaleString("en", { month: "short", timeZone: "UTC" })}</b>
        </span>
      ))}
    </span>
  );
}

function Wallet({ children }: { children: ReactNode }) {
  return (
    <span className="family-wallet">
      <Purse isConnected={false} />
      {children}
    </span>
  );
}

/** Stays true once it was seen, so that everything here moves only once. */
function useSeenOnce(element: RefObject<HTMLElement | null>): boolean {
  const isSeen = useSeen(element);
  const [wasSeen, setWasSeen] = useState(false);
  if (isSeen && !wasSeen) setWasSeen(true);
  return wasSeen;
}
