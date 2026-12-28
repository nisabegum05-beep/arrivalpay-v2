import { transactionUrl } from "@arrivalpay/stellar";
import type { ReactNode } from "react";
import { NewTabLink } from "./NewTabLink.tsx";

type Props = { hash: string; children: ReactNode };

/** The proof: the transaction on a public page that is not ours. */
export function TransactionLink({ hash, children }: Props) {
  return <NewTabLink href={transactionUrl(hash)}>{children}</NewTabLink>;
}
