import type { PromiseStatus } from "@arrivalpay/stellar";
import type { RefObject } from "react";
import { READY_MONEY } from "../demo/terms.ts";
import { Level } from "../roles/Level.tsx";
import { shareOf } from "../roles/share.ts";
import { shown } from "../ui/amount.ts";
import { Rolling } from "../ui/Rolling.tsx";
import { readyMoneyText } from "./ready-money.ts";
import "../roles/side-card.css";

type Props = {
  reserve: bigint;
  openTotal: bigint;
  status: PromiseStatus | undefined;
  /** Where a refund starts to fly. */
  place: RefObject<HTMLElement | null>;
};

export function ReadyMoney({ reserve, openTotal, status, place }: Props) {
  const isOpen = status === "Signed" || status === "OwedToFamily";
  return (
    <section className="side-card card">
      <h2>Ready money</h2>
      <p className="soft">The agency keeps it for refunds.</p>
      <strong ref={place}>
        <Rolling value={shown(reserve)} />
      </strong>
      <Level
        filled={shareOf(reserve, READY_MONEY)}
        striped={isOpen ? shareOf(openTotal, READY_MONEY) : 0}
      />
      <p>{readyMoneyText(status, reserve, openTotal)}</p>
    </section>
  );
}
