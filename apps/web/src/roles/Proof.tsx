import type { ActionId } from "../demo/state.ts";
import type { LogEntry } from "../demo/storage.ts";
import { TransactionLink } from "../ui/TransactionLink.tsx";
import "./proof.css";

const NAMES: Record<ActionId, string> = {
  accounts: "Everyone got an account",
  token: "The test dollar was made",
  contract: "The rules went online",
  wallet: "The family can hold the test dollar",
  deposit: "The agency put in the ready money",
  limit: "The agency set a limit for the school",
  sign: "The school signed",
  "checker 1": "The first checker confirmed the list",
  "checker 2": "The second checker confirmed the list",
  "checker 3": "The third checker confirmed the list",
  claim: "The family got its refund",
  record: "The refusal was recorded",
  close: "The promise was closed",
  release: "The family got the money by bank",
  repay: "The school paid what it owed",
  add: "The agency added money",
  announce: "The agency announced to take money out",
  "new-school": "The family paid the new school",
  support: "The family sent money to the student",
  ticket: "The student paid for the ticket",
  sim: "The student paid for the SIM card",
};

/** Every step as a transaction that anyone can look up. Closed at first: it is not for everyone. */
export function Proof({ log }: { log: LogEntry[] }) {
  return (
    <details className="proof card">
      <summary>
        Proof <span className="soft">{log.length} steps on Stellar</span>
      </summary>
      <ol>
        {log.map(({ id, hash }) => (
          <li key={hash}>
            <TransactionLink hash={hash}>{NAMES[id]}</TransactionLink>
          </li>
        ))}
      </ol>
    </details>
  );
}
