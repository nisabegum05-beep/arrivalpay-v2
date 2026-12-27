import {
  Asset,
  type Horizon,
  Memo,
  Operation,
  TransactionBuilder,
  type xdr,
} from "@stellar/stellar-sdk";
import { formatAmount, type IssuedAsset, parseAmount } from "@arrivalpay/core";
import { findAssetBalance, receivingRoom } from "../accounts/account.ts";
import { httpStatus, safeError, StellarError } from "../errors/stellar-error.ts";
import { horizon } from "../network/horizon.ts";
import type { PreparedInvocation } from "../network/invocations.ts";
import { VALID_FOR_SECONDS } from "../network/submission.ts";
import { network } from "../network/testnet.ts";
import { transactionHash } from "../network/transactions.ts";

export type Payment = {
  from: string;
  to: string;
  amount: string;
  asset: IssuedAsset;
  /** The hash of the request that is paid. */
  memo?: string;
  /** Unix seconds after which the payment must not run any more. */
  latest?: number;
};
/** 0.01 XLM. A normal payment costs 0.00001. */
const MAX_FEE_STROOPS = 100_000;
/** The value that SEP-29 gives an account whose payments need a memo: "1" in base64. */
const MEMO_REQUIRED = "MQ==";

/** Checks both accounts and returns the payment ready to sign. Throws before any signature. */
export async function preparePayment(
  payment: Payment,
  ledger: Horizon.ServerApi.LedgerRecord,
): Promise<PreparedInvocation> {
  const { from, to, amount, asset, memo } = payment;
  if (from === to) throw recipientError("You cannot pay yourself. Switch to another account.");
  const [sender, recipient, fee] = await Promise.all([
    load(from, () => new StellarError("ACCOUNT_MISSING", "Your account does not exist yet.")),
    load(to, () => recipientError("The recipient account does not exist on Testnet yet.")),
    horizon.fetchBaseFee().catch((error: unknown) => {
      throw safeError(error);
    }),
  ]);
  checkSender(sender, payment);
  checkRecipientAccount(recipient, payment);
  checkXlm(sender, fee, ledger.base_reserve_in_stroops);

  const closedAt = Math.floor(Date.parse(ledger.closed_at) / 1000);
  const expiresAt = Math.min(payment.latest ?? Infinity, closedAt + VALID_FOR_SECONDS);
  const transaction = new TransactionBuilder(sender, {
    fee: String(fee),
    networkPassphrase: network.passphrase,
    timebounds: { minTime: 0, maxTime: expiresAt },
    ...(memo && { memo: Memo.hash(memo) }),
  })
    .addOperation(paymentOperation(to, asset, amount))
    .build();
  return {
    method: "payment",
    xdr: transaction.toXDR(),
    sourceAddress: from,
    hash: transactionHash(transaction),
    expiresAt,
    fee: formatAmount(BigInt(fee)),
    expected: undefined,
  };
}

function paymentOperation(destination: string, asset: IssuedAsset, amount: string): xdr.Operation {
  return Operation.payment({ destination, asset: new Asset(asset.code, asset.issuer), amount });
}

async function load(address: string, missing: () => Error): Promise<Horizon.AccountResponse> {
  try {
    return await horizon.loadAccount(address);
  } catch (error) {
    throw httpStatus(error) === 404 ? missing() : safeError(error);
  }
}

function checkSender(account: Horizon.AccountResponse, { asset, amount }: Payment): void {
  const held = findAssetBalance(account, asset);
  if (held && !held.is_authorized)
    throw new StellarError("LOW_BALANCE", `Your ${asset.code} is frozen by its issuer.`);
  const free = held ? parseAmount(held.balance) - parseAmount(held.selling_liabilities) : 0n;
  if (free < parseAmount(amount))
    throw new StellarError(
      "LOW_BALANCE",
      `Your ${asset.code} balance is too low for this payment. Nothing was sent.`,
    );
}

function checkRecipientAccount(account: Horizon.AccountResponse, payment: Payment): void {
  const { code } = payment.asset;
  const held = findAssetBalance(account, payment.asset);
  if (!held)
    throw recipientError(`The recipient has no trustline for ${code}, so it cannot receive it.`);
  if (!held.is_authorized) throw recipientError(`The recipient is frozen for ${code}.`);
  if (receivingRoom(held) < parseAmount(payment.amount))
    throw recipientError("The recipient has no room for this amount.");
  // Its memo would have to name the customer. Ours names the request, so the money could be lost.
  if (account.data_attr?.["config.memo_required"] === MEMO_REQUIRED)
    throw recipientError(
      "The recipient needs a memo of its own, like an exchange account. Ask for another address.",
    );
}

/** Every account must keep some XLM, more for each thing that it stores. */
function checkXlm(account: Horizon.AccountResponse, fee: number, reserve: number): void {
  const isWhole = [fee, reserve].every((value) => Number.isSafeInteger(value) && value > 0);
  if (!isWhole || fee > MAX_FEE_STROOPS)
    throw new StellarError(
      "INVALID_RESPONSE",
      "The network returned an unusual fee or reserve. Try again later.",
    );
  const { subentry_count, num_sponsoring, num_sponsored } = account;
  const entries = 2 + subentry_count + (num_sponsoring ?? 0) - (num_sponsored ?? 0);
  const native = account.balances.find((balance) => balance.asset_type === "native");
  const free = native ? parseAmount(native.balance) - parseAmount(native.selling_liabilities) : 0n;
  if (free < BigInt(entries) * BigInt(reserve) + BigInt(fee))
    throw new StellarError(
      "LOW_RESERVE",
      "Keep enough XLM for the reserve of your account and the network fee.",
    );
}

function recipientError(message: string): StellarError {
  return new StellarError("RECIPIENT", message);
}
