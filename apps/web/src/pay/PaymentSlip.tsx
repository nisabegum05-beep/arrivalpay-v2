import type { PaymentPreview } from "@arrivalpay/core";
import type { RefObject } from "react";
import { Mouse } from "../drawings/Mouse.tsx";
import { Stamp } from "../examples/Stamp.tsx";
import { momentOf } from "../ui/date.ts";

type Props = {
  preview: PaymentPreview;
  isPaid: boolean;
  /** Where the money flies to. */
  payee: RefObject<HTMLElement | null>;
};

/** Everything that a payer must see before paying, as a slip of paper. */
export function PaymentSlip({ preview, isPaid, payee }: Props) {
  const { to, amount, purpose, expiresAt } = preview;
  return (
    <article className="slip" aria-label="What this link asks for">
      <div className="slip-paper">
        <p className="slip-amount">{amount.replace(/\.00$/, "")}</p>
        <dl>
          <dt>To</dt>
          <dd>
            <strong ref={payee}>{to.claimedName}</strong>
            <span className="soft">
              Whoever made this link wrote the name. Nobody has checked it.
            </span>
          </dd>
          <dt>Account</dt>
          <dd className="address">{to.address}</dd>
          <dt>For</dt>
          <dd className="slip-purpose">
            {purpose.label}: {purpose.description}
          </dd>
          <dt>Can be paid until</dt>
          <dd>{momentOf(expiresAt)}</dd>
        </dl>
      </div>
      {isPaid && (
        <>
          <div className="slip-stamp">
            <Stamp word="Paid" />
          </div>
          <div className="slip-student">
            <Mouse pose="thumbs-up" />
          </div>
        </>
      )}
    </article>
  );
}
