import { Asset, Horizon, Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { type ArrivalRequest, createRequest } from "@arrivalpay/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountFixture, assetFixture, TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { horizon } from "../network/horizon.ts";
import { network } from "../network/testnet.ts";
import { checkArrivalPayment, findArrivalPayment, prepareArrivalPayment } from "./payment.ts";

const BASE_RESERVE = 5_000_000;
const HASH = "ab".repeat(32);

const student = Keypair.random().publicKey();
const merchant = Keypair.random().publicKey();
let request: ArrivalRequest;
let accounts: Record<string, Horizon.AccountResponse>;

/** Stands in for a Horizon query builder: every filter returns itself, `call` gives the result. */
function query(result: unknown) {
  const builder = {
    call: () => Promise.resolve(result),
    order: () => builder,
    limit: () => builder,
    transaction: () => builder,
    forTransaction: () => builder,
    forAccount: () => builder,
  };
  return builder as never;
}

function holder(address: string, overrides: Parameters<typeof assetFixture>[1] = {}) {
  const account = accountFixture(address);
  account.balances.push(assetFixture(TEST_ASSET.issuer, overrides));
  return account;
}

function mockRecordedPayment(payment: object = {}, transaction: object = {}) {
  const record = {
    type: Horizon.HorizonApi.OperationResponseType.payment,
    from: student,
    to: merchant,
    asset_type: "credit_alphanum12",
    asset_code: TEST_ASSET.code,
    asset_issuer: TEST_ASSET.issuer,
    amount: request.amount,
    transaction_hash: HASH,
    ...payment,
  };
  vi.spyOn(horizon, "payments").mockReturnValue(query({ records: [record] }));
  vi.spyOn(horizon, "transactions").mockReturnValue(
    query({ successful: true, memo_type: "text", memo: request.reference, ...transaction }),
  );
}

beforeEach(() => {
  request = createRequest(merchant, "6", TEST_ASSET);
  accounts = { [student]: holder(student), [merchant]: holder(merchant) };
  vi.spyOn(horizon, "loadAccount").mockImplementation((id) => Promise.resolve(accounts[id]!));
  vi.spyOn(horizon, "ledgers").mockReturnValue(
    query({ records: [{ base_reserve_in_stroops: BASE_RESERVE }] }),
  );
  vi.spyOn(horizon, "fetchBaseFee").mockResolvedValue(100);
});
afterEach(() => vi.restoreAllMocks());

describe("preparing a payment", () => {
  it("builds one payment with exactly the requested recipient, asset, amount and reference", async () => {
    const prepared = await prepareArrivalPayment(request, student, TEST_ASSET);
    const tx = TransactionBuilder.fromXDR(prepared.xdr, network.passphrase);
    expect(tx.operations).toHaveLength(1);
    expect(tx.operations[0]).toMatchObject({
      type: "payment",
      destination: merchant,
      amount: "6.0000000",
      asset: new Asset(TEST_ASSET.code, TEST_ASSET.issuer),
    });
    expect("memo" in tx && new TextDecoder().decode(tx.memo.value as Uint8Array)).toBe(
      request.reference,
    );
    expect(prepared.expiresAt).toBeLessThanOrEqual(request.expiresAt);
  });

  it("does not let the recipient pay their own request", async () => {
    await expect(prepareArrivalPayment(request, merchant, TEST_ASSET)).rejects.toThrow(
      "cannot pay themselves",
    );
  });

  it("does not count money that is promised to open offers", async () => {
    accounts[student] = holder(student, { balance: "6.0000000", selling_liabilities: "0.0000001" });
    await expect(prepareArrivalPayment(request, student, TEST_ASSET)).rejects.toThrow(
      "balance is too low",
    );
  });

  it("rejects a recipient without a trustline, a frozen one, or one without room", async () => {
    const unable = [
      accountFixture(merchant),
      holder(merchant, { is_authorized: false }),
      holder(merchant, { balance: "5.0000000", limit: "10.9999999" }),
    ];
    for (const account of unable) {
      accounts[merchant] = account;
      await expect(prepareArrivalPayment(request, student, TEST_ASSET)).rejects.toThrow(
        "recipient needs an authorized",
      );
    }
  });

  it("keeps the XLM reserve and the fee untouched, to the last unit", async () => {
    const withXlm = (balance: string) => {
      const account = holder(student);
      account.balances[0] = { ...account.balances[0], balance } as never;
      return account;
    };
    accounts[student] = withXlm("1.0000099");
    await expect(prepareArrivalPayment(request, student, TEST_ASSET)).rejects.toThrow(
      "Keep enough",
    );
    accounts[student] = withXlm("1.0000100");
    await expect(prepareArrivalPayment(request, student, TEST_ASSET)).resolves.toBeDefined();
  });

  it("refuses an unusually high network fee", async () => {
    vi.spyOn(horizon, "fetchBaseFee").mockResolvedValue(100_001);
    await expect(prepareArrivalPayment(request, student, TEST_ASSET)).rejects.toThrow(
      "unsupported fee",
    );
  });
});

describe("recognising a payment", () => {
  it("accepts and finds the exact payment", async () => {
    mockRecordedPayment();
    expect(await checkArrivalPayment(request, HASH, student)).toMatchObject({ state: "confirmed" });
    expect(await findArrivalPayment(request)).toBe(HASH);
  });

  it.each([
    ["amount", { amount: "5.9999999" }, {}],
    ["recipient", { to: student }, {}],
    ["issuer", { asset_issuer: student }, {}],
    ["reference", {}, { memo: "AP-00000000000000000000" }],
  ])("rejects a payment with another %s", async (_name, payment, transaction) => {
    mockRecordedPayment(payment, transaction);
    await expect(checkArrivalPayment(request, HASH)).rejects.toThrow("does not pay the exact");
    expect(await findArrivalPayment(request)).toBeNull();
  });

  it("does not take a payment from someone else for the student's own", async () => {
    mockRecordedPayment();
    await expect(checkArrivalPayment(request, HASH, merchant)).rejects.toThrow();
  });
});
