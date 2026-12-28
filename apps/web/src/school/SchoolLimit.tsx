import { Level } from "../roles/Level.tsx";
import { shareOf } from "../roles/share.ts";
import { shown } from "../ui/amount.ts";
import { Rolling } from "../ui/Rolling.tsx";
import "../roles/side-card.css";

type Props = { limit: bigint; openTotal: bigint };

/** What the school can still promise. It never puts in money of its own. */
export function SchoolLimit({ limit, openTotal }: Props) {
  return (
    <section className="side-card card">
      <h2>You can still promise</h2>
      <p className="soft">The agency lets you promise up to {shown(limit)} in all.</p>
      <strong>
        <Rolling value={shown(limit - openTotal)} />
      </strong>
      <Level filled={shareOf(openTotal, limit)} />
      <p>Open now: {shown(openTotal)}. You put no money in for this.</p>
    </section>
  );
}
