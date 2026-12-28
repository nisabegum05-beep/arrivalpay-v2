import { xdr } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ledgerOffer } from "../../test/fixtures/ledger-entries.ts";
import { TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { sorobanServer } from "../network/rpc.ts";
import { offerMadeBy } from "./market.ts";

const HASH = "ab".repeat(32);
/** The network answers with a transaction that had this one operation. */
function answer(result: xdr.OperationResultTr): void {
  const resultXdr = new xdr.TransactionResult({
    feeCharged: 100n,
    result: xdr.TransactionResultResult.txSuccess([xdr.OperationResult.opInner(result)]),
    ext: xdr.TransactionResultExt.v0(),
  });
  const found = { status: "SUCCESS", resultXdr } as never;
  vi.spyOn(sorobanServer, "getTransaction").mockResolvedValue(found);
}
afterEach(() => void vi.restoreAllMocks());

describe("the offer that a transaction has made", () => {
  it("is named by its seller and its number", async () => {
    const entry = ledgerOffer({ id: 1_494_385n }).val.value as xdr.OfferEntry;
    const made = new xdr.ManageOfferSuccessResult({
      offersClaimed: [],
      offer: xdr.ManageOfferSuccessResultOffer.manageOfferCreated(entry),
    });
    const success = xdr.ManageSellOfferResult.manageSellOfferSuccess(made);
    answer(xdr.OperationResultTr.manageSellOffer(success));
    expect(await offerMadeBy(HASH)).toEqual({ seller: TEST_ASSET.issuer, id: "1494385" });
  });

  it("is missing when the transaction did something else", async () => {
    answer(xdr.OperationResultTr.payment(xdr.PaymentResult.paymentSuccess()));
    expect(await offerMadeBy(HASH)).toBeUndefined();
  });
});
