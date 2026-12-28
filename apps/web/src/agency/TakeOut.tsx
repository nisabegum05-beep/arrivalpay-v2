import type { PendingWithdrawal } from "@arrivalpay/stellar";
import { TO_TAKE_OUT } from "../demo/terms.ts";
import { ActionButton } from "../ui/ActionButton.tsx";
import { shown } from "../ui/amount.ts";
import { dayOf } from "../ui/date.ts";
import type { AgencyControls } from "./AgencyScreen.tsx";
import { withdrawalText } from "./agency-state.ts";

type Props = { pending: PendingWithdrawal | null; demo: AgencyControls };

/** The agency can take its own money out, but never without telling every family first. */
export function TakeOut({ pending, demo }: Props) {
  return (
    <section className="take-out later">
      <h2>Taking money out</h2>
      <p>{withdrawalText(pending)}</p>
      {pending ? (
        <ol>
          <li>
            <strong>Announced</strong>
            {dayOf(pending.announcedAt)}
          </li>
          <li>
            <strong>Can leave from</strong>
            {dayOf(pending.earliest)}
          </li>
          <li>
            <strong>Until</strong>
            {dayOf(pending.latest)}
          </li>
        </ol>
      ) : (
        <ActionButton
          kind="small"
          state={demo.state.actions.announce}
          onPress={() => void demo.announceWithdrawal()}
          onLookAgain={() => void demo.lookAgain("agent")}
        >
          Announce {shown(TO_TAKE_OUT)}
        </ActionButton>
      )}
    </section>
  );
}
