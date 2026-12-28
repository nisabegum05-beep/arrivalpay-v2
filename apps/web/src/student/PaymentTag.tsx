import { PAYMENT_KINDS, parseAmount } from "@arrivalpay/core";
import { type PaymentId, PAYMENTS } from "../demo/payments.ts";
import { Stamp } from "../examples/Stamp.tsx";
import { shown } from "../ui/amount.ts";
import { Button } from "../ui/Button.tsx";
import { TransactionLink } from "../ui/TransactionLink.tsx";

type Props = {
  id: PaymentId;
  /** The transaction, once it is paid. */
  hash: string | undefined;
  onOpen: () => void;
};

/** A payment link as a luggage tag: who asks for how much, and for what. */
export function PaymentTag({ id, hash, onOpen }: Props) {
  const { payer, terms } = PAYMENTS[id];
  const { recipientName, kind, description, amount } = terms;
  return (
    <li className="tag" data-paid={hash !== undefined}>
      <div>
        <strong>{recipientName}</strong>
        <span className="soft">
          {PAYMENT_KINDS[kind]}: {description}
        </span>
      </div>
      <strong className="tag-amount">{shown(parseAmount(amount))}</strong>
      {hash ? (
        <div className="tag-paid">
          <Stamp word="Paid" />
          <TransactionLink hash={hash}>Proof</TransactionLink>
        </div>
      ) : (
        <Button kind="small" onPress={onOpen}>
          {payer === "family" ? "Open it as your family" : "Open the link"}
        </Button>
      )}
    </li>
  );
}
