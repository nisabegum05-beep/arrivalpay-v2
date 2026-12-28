import { Asset, type Horizon, Operation, type xdr } from "@stellar/stellar-sdk";
import { type IssuedAsset, parseAmount } from "@arrivalpay/core";
import {
  findAssetBalance,
  loadExisting,
  loadOwnAccount,
  receivingRoom,
} from "../accounts/account.ts";
import { checkXlm } from "../accounts/xlm.ts";
import { prepareClassic } from "../network/classic.ts";
import { safeError, StellarError } from "../errors/stellar-error.ts";
import { horizon } from "../network/horizon.ts";
import type { PreparedInvocation } from "../network/invocations.ts";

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
/** The value that SEP-29 gives an account whose payments need a memo: "1" in base64. */
const MEMO_REQUIRED = "MQ==";

/** Checks both accounts and returns the payment ready to sign. Throws before any signature. */
export async function preparePayment(
  payment: Payment,
  ledger: Horizon.ServerApi.LedgerRecord,
): Promise<PreparedInvocation> {
  const { from, to, amount, asset } = payment;
  if (from === to) throw recipientError("You cannot pay yourself. Switch to another account.");
  const [sender, recipient, fee] = await Promise.all([
    loadOwnAccount(from, asset),
    loadExisting(to, asset, () =>
      recipientError("The recipient account does not exist on Testnet yet."),
    ),
    horizon.fetchBaseFee().catch((error: unknown) => {
      throw safeError(error);
    }),
  ]);
  checkSender(sender, payment);
  checkRecipientAccount(recipient, payment);
  checkXlm(sender, { fee, reserve: ledger.base_reserve_in_stroops });

  const operation = paymentOperation(to, asset, amount);
  return prepareClassic("payment", sender, operation, { ...payment, fee, ledger });
}

function paymentOperation(destination: string, asset: IssuedAsset, amount: string): xdr.Operation {
  return Operation.payment({ destination, asset: new Asset(asset.code, asset.issuer), amount });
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

function recipientError(message: string): StellarError {
  return new StellarError("RECIPIENT", message);
}
