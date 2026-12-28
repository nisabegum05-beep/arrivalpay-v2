import type { PromiseStatus } from "@arrivalpay/stellar";
import type { CSSProperties, RefObject } from "react";
import { READY_MONEY } from "../demo/terms.ts";
import { shown } from "../ui/amount.ts";
import { Rolling } from "../ui/Rolling.tsx";
import { readyMoneyText } from "./ready-money.ts";
import "./ready-money.css";

type Props = {
  reserve: bigint;
  openTotal: bigint;
  status: PromiseStatus | undefined;
  /** Where a refund starts to fly. */
  place: RefObject<HTMLElement | null>;
};

export function ReadyMoney({ reserve, openTotal, status, place }: Props) {
  const isOpen = status === "Signed" || status === "OwedToFamily";
  const share = (units: bigint) => Number((units * 100n) / READY_MONEY);
  const parts = { "--ready": share(reserve), "--open": isOpen ? share(openTotal) : 0 };
  return (
    <section className="ready-money card">
      <h2>Ready money</h2>
      <p className="soft">The agency keeps it for refunds.</p>
      <strong ref={place}>
        <Rolling value={shown(reserve)} />
      </strong>
      <div className="level" style={parts as CSSProperties} aria-hidden="true">
        <i />
      </div>
      <p>{readyMoneyText(status, reserve, openTotal)}</p>
    </section>
  );
}
