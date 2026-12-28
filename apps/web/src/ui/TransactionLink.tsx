import { transactionUrl } from "@arrivalpay/stellar";
import type { ReactNode } from "react";

type Props = { hash: string; children: ReactNode };

/** The proof: the transaction on a public page that is not ours. */
export function TransactionLink({ hash, children }: Props) {
  return (
    <a href={transactionUrl(hash)} target="_blank" rel="noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}
