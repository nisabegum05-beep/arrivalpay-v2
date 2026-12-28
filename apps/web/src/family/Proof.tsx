import type { LogEntry } from "../demo/storage.ts";
import type { FamilyView } from "./family-state.ts";
import { TransactionLink } from "../ui/TransactionLink.tsx";
import "./proof.css";

const NAMES: Record<string, string> = {
  accounts: "Everyone got an account",
  token: "The test dollar was made",
  contract: "The rules went online",
  deposit: "The agency put in the ready money",
  limit: "The agency set a limit for the school",
  sign: "The school signed",
  "checker 1": "The first checker confirmed the list",
  "checker 2": "The second checker confirmed the list",
  release: "The family closed the promise",
  repay: "The school paid the agency",
};

type Props = { log: LogEntry[]; result: FamilyView["result"] };

/** Every step as a transaction that anyone can look up. Closed at first: it is not for everyone. */
export function Proof({ log, result }: Props) {
  const claimed = result === "Approved" ? "The promise was closed" : "The family got its refund";
  return (
    <details className="proof card">
      <summary>
        Proof <span className="soft">{log.length} steps on Stellar</span>
      </summary>
      <ol>
        {log.map(({ id, hash }) => (
          <li key={hash}>
            <TransactionLink hash={hash}>{NAMES[id] ?? claimed}</TransactionLink>
          </li>
        ))}
      </ol>
    </details>
  );
}
