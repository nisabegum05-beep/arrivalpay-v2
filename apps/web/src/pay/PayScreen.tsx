import { parseAmount, type PaymentRequest, previewRequest } from "@arrivalpay/core";
import { useRef, useState } from "react";
import { navigate } from "../app/navigation.ts";
import type { ActionState } from "../demo/action.ts";
import type { Demo } from "../demo/demo.ts";
import { type PaymentId, PAYMENTS } from "../demo/payments.ts";
import type { Payer } from "../demo/people.ts";
import { FlyingMoney } from "../roles/FlyingMoney.tsx";
import { Money, type MoneyView } from "../roles/Money.tsx";
import { Sentence } from "../roles/Sentence.tsx";
import { useNews } from "../roles/use-news.ts";
import { ActionButton } from "../ui/ActionButton.tsx";
import { shown } from "../ui/amount.ts";
import { Button } from "../ui/Button.tsx";
import { TransactionLink } from "../ui/TransactionLink.tsx";
import { PaymentSlip } from "./PaymentSlip.tsx";
import { paymentView } from "./payment-state.ts";
import { useSearch } from "./use-search.ts";
import "./pay.css";

export type PayControls = Pick<Demo, "state" | "open" | "pay" | "lookAgain">;
type Opened = { id: PaymentId; request: PaymentRequest };
const PAYERS: Record<Payer, string> = { family: "the family", student: "the student" };

/** What the address of this page asks for. */
export function PayScreen({ demo }: { demo: PayControls }) {
  const [opened] = useState(() => openedLink(demo));
  if (typeof opened === "string")
    return (
      <section className="payment card">
        <Sentence title="This link cannot be paid." text={opened} />
        <Back />
      </section>
    );
  return <Payment demo={demo} {...opened} />;
}

function openedLink(demo: PayControls): Opened | string {
  try {
    return demo.open(location.href);
  } catch (error) {
    return (error as Error).message;
  }
}

function Payment({ demo, id, request }: Opened & { demo: PayControls }) {
  const { facts, actions } = demo.state;
  const { payer } = PAYMENTS[id];
  const [search, searchAgain] = useSearch(request);
  const action = actions[id] ?? { phase: "idle" };
  const units = parseAmount(request.amount);
  const amount = shown(units);
  const view = paymentView({ action, search, amount });
  const isPaidNow = action.phase === "settled";
  const [purse, payee] = [useRef<HTMLElement>(null), useRef<HTMLElement>(null)];
  return (
    <section className="payment card" aria-label="Payment link">
      <PaymentSlip preview={previewRequest(request)} isPaid={view.state === "paid"} payee={payee} />
      <div className="payer">
        <p className="payer-name">You pay as {PAYERS[payer]}</p>
        <Sentence title={view.title} text={view.text} />
        <Money
          view={moneyOf(facts!.balances[payer], units, view.state, isPaidNow)}
          place={purse}
          isLanding={false}
        />
        {(view.canPay || view.state === "unknown") && (
          <PayButton demo={demo} id={id} action={action} amount={amount} />
        )}
        {view.canLookAgain && (
          <Button kind="small" onPress={searchAgain}>
            Look again
          </Button>
        )}
        {view.hash && <TransactionLink hash={view.hash}>Proof of this payment</TransactionLink>}
        <Back />
      </div>
      <FlyingMoney from={purse} to={payee} isOnItsWay={useNews(isPaidNow)} />
    </section>
  );
}

type PayButtonProps = { demo: PayControls; id: PaymentId; action: ActionState; amount: string };
function PayButton({ demo, id, action, amount }: PayButtonProps) {
  return (
    <div className="actions">
      <ActionButton
        state={action}
        onPress={() => void demo.pay(id)}
        onLookAgain={() => void demo.lookAgain(PAYMENTS[id].payer)}
      >
        Pay {amount}
      </ActionButton>
    </div>
  );
}

/** What the payer has, and what will be left. Both come from the chain once it is paid. */
function moneyOf(has: bigint, amount: bigint, state: string, isPaidNow: boolean): MoneyView {
  if (isPaidNow)
    return { before: shown(has + amount), after: shown(has), note: "left", hasArrived: true };
  if (state === "paid" || has < amount) return { before: shown(has), hasArrived: false };
  return {
    before: shown(has),
    after: shown(has - amount),
    note: "left after it",
    hasArrived: false,
  };
}

function Back() {
  return (
    <Button kind="small" onPress={() => void navigate("/student")}>
      Back to the student
    </Button>
  );
}
