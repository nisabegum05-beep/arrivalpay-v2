import { type Horizon, Memo, TransactionBuilder, type xdr } from "@stellar/stellar-sdk";
import { formatAmount } from "@arrivalpay/core";
import type { PreparedInvocation } from "./invocations.ts";
import { VALID_FOR_SECONDS } from "./submission.ts";
import { network } from "./testnet.ts";
import { transactionHash } from "./transactions.ts";

/** Builds a transaction that calls no contract, ready to sign, for `SigningSession.send`. */
export function prepareClassic(
  method: string,
  sender: Horizon.AccountResponse,
  operation: xdr.Operation,
  terms: {
    fee: number;
    ledger: Horizon.ServerApi.LedgerRecord;
    /** 32 bytes as hex. */
    memo?: string;
    /** Unix seconds after which it must not run any more. */
    latest?: number;
  },
): PreparedInvocation {
  const { fee, ledger, memo, latest = Infinity } = terms;
  const closedAt = Math.floor(Date.parse(ledger.closed_at) / 1000);
  const expiresAt = Math.min(latest, closedAt + VALID_FOR_SECONDS);
  const transaction = new TransactionBuilder(sender, {
    fee: String(fee),
    networkPassphrase: network.passphrase,
    timebounds: { minTime: 0, maxTime: expiresAt },
    ...(memo && { memo: Memo.hash(memo) }),
  })
    .addOperation(operation)
    .build();
  return {
    method,
    xdr: transaction.toXDR(),
    sourceAddress: sender.accountId(),
    hash: transactionHash(transaction),
    expiresAt,
    fee: formatAmount(BigInt(fee)),
    expected: undefined,
  };
}
