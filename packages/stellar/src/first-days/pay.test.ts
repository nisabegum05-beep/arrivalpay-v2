import { Asset, type Horizon, Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { createRequest, type PaymentRequest, previewRequest, requestHash } from "@arrivalpay/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeHorizon, holder, type Payment } from "../../test/fixtures/fake-horizon.ts";
import { fakeRpc, testSigner } from "../../test/fixtures/fake-rpc.ts";
import { accountFixture, TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { horizon } from "../network/horizon.ts";
import { SigningSession } from "../network/session.ts";
import { network } from "../network/testnet.ts";
import { payRequest, sendToStudent } from "./pay.ts";

const OFFLINE = [new Error("offline")];
const seller = Keypair.random().publicKey();
let signer: ReturnType<typeof testSigner>;
let session: SigningSession;
let request: PaymentRequest;
let accounts: Record<string, Horizon.AccountResponse>;

const newRequest = (recipient = seller) =>
  createRequest(
    { recipient, recipientName: "Tram", amount: "6", kind: "transport", description: "Pass" },
    TEST_ASSET,
  );
const pay = (by = session, what = request) => payRequest(by, what, TEST_ASSET);
const recorded = (): Payment => ({
  from: signer.address,
  to: seller,
  amount: "6.0000000",
  memo: requestHash(request),
});
/** Lets all waiting times pass. */
async function settled<T>(call: Promise<T>): Promise<T> {
  call.catch(() => undefined);
  await vi.runAllTimersAsync();
  return call;
}

beforeEach(() => {
  vi.useFakeTimers();
  signer = testSigner();
  session = new SigningSession(signer);
  request = newRequest();
  accounts = { [signer.address]: holder(signer.address), [seller]: holder(seller) };
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("paying a request", () => {
  it("signs one payment with exactly the recipient, asset, amount and hash of the request", async () => {
    fakeHorizon({ accounts });
    fakeRpc({});
    expect(await settled(pay())).toMatchObject({
      state: "confirmed",
      alreadyPaid: false,
      paidBy: signer.address,
    });
    const { xdr, expiresAt } = signer.signed[0]!;
    const tx = TransactionBuilder.fromXDR(xdr, network.passphrase);
    expect(tx.operations).toHaveLength(1);
    expect(tx.operations[0]).toMatchObject({
      type: "payment",
      destination: seller,
      amount: "6.0000000",
      asset: new Asset(TEST_ASSET.code, TEST_ASSET.issuer),
    });
    const memo = "memo" in tx ? (tx.memo.value as Uint8Array) : [];
    expect(Array.from(memo, (byte) => byte.toString(16).padStart(2, "0")).join("")).toBe(
      requestHash(request),
    );
    expect(expiresAt).toBeLessThanOrEqual(request.expiresAt);
  });

  it("never lets the payment run after the request has ended", async () => {
    vi.setSystemTime((request.expiresAt - 60) * 1000);
    fakeHorizon({ accounts });
    fakeRpc({});
    await settled(pay());
    expect(signer.signed[0]!.expiresAt).toBe(request.expiresAt);
  });
});

describe("the same request", () => {
  it("is paid once when two calls come at the same time", async () => {
    fakeHorizon({ accounts });
    const { send } = fakeRpc({});
    const other = testSigner();
    accounts[other.address] = holder(other.address);
    const calls = [pay(), pay(), pay(new SigningSession(other))];
    const results = await settled(Promise.all(calls));
    expect(new Set(results.map(({ hash }) => hash)).size).toBe(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(signer.signed.length + other.signed.length).toBe(1);
  });

  it("is not paid again when the payment is already on the chain", async () => {
    fakeHorizon({ accounts, payments: [recorded()] });
    const { send } = fakeRpc({});
    const result = await settled(pay(new SigningSession(testSigner())));
    expect(result).toMatchObject({
      state: "confirmed",
      alreadyPaid: true,
      paidBy: signer.address,
      hash: "ab".repeat(32),
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("is not paid when the search for an earlier payment was not finished", async () => {
    fakeHorizon({ accounts, brokenPage: 1 });
    const { send } = fakeRpc({});
    await expect(settled(pay())).rejects.toMatchObject({
      code: "NOT_CHECKED",
      message: expect.stringMatching(
        /Could not check.*already paid.*no payment was sent/,
      ) as string,
    });
    expect(signer.signed).toHaveLength(0);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("a payment whose result is unknown", () => {
  /** Another wallet in the same program: its own session knows nothing about the open payment. */
  const otherSession = () => {
    const other = testSigner();
    accounts[other.address] = holder(other.address);
    return new SigningSession(other);
  };

  it.each([
    ["the same account", () => session],
    ["another account", otherSession],
  ])("blocks a new payment from %s and is looked up first", async (_, by) => {
    fakeHorizon({ accounts });
    const { send } = fakeRpc({ found: OFFLINE });
    const first = await settled(pay());
    expect(first).toMatchObject({ state: "pending", alreadyPaid: false });
    expect(first.expiresAt).toBeGreaterThan(0);

    expect(await settled(pay(by()))).toMatchObject({ state: "pending", hash: first.hash });
    expect(send).toHaveBeenCalledTimes(1);

    fakeRpc({ found: [{ status: "SUCCESS" }] });
    expect(await settled(pay(by()))).toMatchObject({
      state: "confirmed",
      alreadyPaid: true,
      hash: first.hash,
    });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("can be paid again once it is certain that the payment never ran", async () => {
    fakeHorizon({ accounts });
    const { send } = fakeRpc({ found: OFFLINE });
    expect((await settled(pay())).state).toBe("pending");
    // The request and the session both ask about the first payment. The third answer is new.
    const failed = { status: "FAILED" };
    fakeRpc({ found: [failed, failed, { status: "SUCCESS" }] });
    expect(await settled(pay())).toMatchObject({ state: "confirmed", alreadyPaid: false });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("is found on the chain after a restart that kept the open transaction", async () => {
    fakeHorizon({ accounts, payments: [recorded()] });
    const { send } = fakeRpc({ found: [{ status: "SUCCESS" }] });
    const open = { hash: "ab".repeat(32), expiresAt: Math.floor(Date.now() / 1000) + 60 };
    const result = await settled(pay(new SigningSession(signer, open)));
    expect(result).toMatchObject({ state: "confirmed", alreadyPaid: true });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("what is checked before the signature", () => {
  const withXlm = (balance: string) => {
    const account = holder(signer.address);
    account.balances[0] = { ...account.balances[0], balance } as never;
    return account;
  };
  const memoRequired = () =>
    Object.assign(holder(seller), { data_attr: { "config.memo_required": "MQ==" } });
  const none = undefined as never;

  it.each<[string, () => Record<string, Horizon.AccountResponse>, RegExp]>([
    [
      "the balance is too low",
      () => ({ [signer.address]: holder(signer.address, { balance: "5.9999999" }) }),
      /Your TESTUSD balance is too low/,
    ],
    [
      "part of the balance is promised to open offers",
      () => ({
        [signer.address]: holder(signer.address, {
          balance: "6.0000000",
          selling_liabilities: "0.0000001",
        }),
      }),
      /Your TESTUSD balance is too low/,
    ],
    ["the payer has no account", () => ({ [signer.address]: none }), /Your account does not exist/],
    ["there is too little XLM", () => ({ [signer.address]: withXlm("1.0000099") }), /enough XLM/],
    ["the recipient does not exist", () => ({ [seller]: none }), /recipient.*does not exist/],
    ["the recipient has no trustline", () => ({ [seller]: accountFixture(seller) }), /trustline/],
    [
      "the recipient is frozen",
      () => ({ [seller]: holder(seller, { is_authorized: false }) }),
      /recipient.*frozen/,
    ],
    [
      "the recipient has no room",
      () => ({ [seller]: holder(seller, { balance: "5.0000000", limit: "10.9999999" }) }),
      /recipient.*no room/,
    ],
    ["the recipient needs a memo of its own", () => ({ [seller]: memoRequired() }), /exchange/],
  ])("stops when %s", async (_, changes, sentence) => {
    fakeHorizon({ accounts: { ...accounts, ...changes() } });
    const { send } = fakeRpc({});
    await expect(settled(pay())).rejects.toThrow(sentence);
    expect(signer.signed).toHaveLength(0);
    expect(send).not.toHaveBeenCalled();
  });

  it("accepts the last unit of XLM that is needed for the reserve and the fee", async () => {
    fakeHorizon({ accounts: { ...accounts, [signer.address]: withXlm("1.0000100") } });
    fakeRpc({});
    expect((await settled(pay())).state).toBe("confirmed");
  });

  it("refuses an unusually high network fee", async () => {
    fakeHorizon({ accounts });
    fakeRpc({});
    vi.spyOn(horizon, "fetchBaseFee").mockResolvedValue(100_001);
    await expect(settled(pay())).rejects.toThrow(/unusual fee/);
    expect(signer.signed).toHaveLength(0);
  });

  it("does not let a recipient pay itself", async () => {
    fakeHorizon({ accounts });
    fakeRpc({});
    await expect(settled(pay(session, newRequest(signer.address)))).rejects.toThrow(/yourself/);
  });

  it("refuses an expired request by the clock of the network, not of this computer", async () => {
    fakeHorizon({ accounts, clock: request.expiresAt + 1 });
    fakeRpc({});
    await expect(settled(pay())).rejects.toThrow(/has expired/);
    expect(signer.signed).toHaveLength(0);
  });

  it("refuses a request that was changed after it was read", async () => {
    fakeHorizon({ accounts });
    fakeRpc({});
    await expect(settled(pay(session, { ...request, amount: "6" }))).rejects.toThrow(/damaged/);
  });
});

describe("a student who asks the family for money", () => {
  const ask = () =>
    createRequest(
      {
        recipient: seller,
        recipientName: "Made-up student",
        amount: "15",
        kind: "family-support",
        description: "First weeks",
      },
      TEST_ASSET,
    );

  it("shows the family the full address of the student before it signs", () => {
    expect(previewRequest(ask())).toMatchObject({
      to: { address: seller, claimedName: "Made-up student" },
      amount: "15.00",
      purpose: { label: "Money from the family" },
    });
  });

  it("gets the money once, however often the family presses Pay", async () => {
    accounts[signer.address] = holder(signer.address, { balance: "40.0000000" });
    fakeHorizon({ accounts });
    const { send } = fakeRpc({});
    const asked = ask();
    await settled(Promise.all([pay(session, asked), pay(session, asked)]));
    expect(send).toHaveBeenCalledTimes(1);
    const tx = TransactionBuilder.fromXDR(signer.signed[0]!.xdr, network.passphrase);
    expect(tx.operations[0]).toMatchObject({ destination: seller, amount: "15.0000000" });
  });
});

describe("sending money to a student", () => {
  it("sends the amount without a memo", async () => {
    fakeHorizon({ accounts });
    fakeRpc({});
    const result = await settled(sendToStudent(session, seller, "6", TEST_ASSET));
    expect(result.state).toBe("confirmed");
    const tx = TransactionBuilder.fromXDR(signer.signed[0]!.xdr, network.passphrase);
    expect(tx.operations[0]).toMatchObject({ destination: seller, amount: "6.0000000" });
    expect("memo" in tx && tx.memo.type).toBe("none");
  });

  it.each([
    ["an address with M", () => "M" + "A".repeat(68), "6", /starts with M/],
    ["an address with C", () => "C" + "A".repeat(55), "6", /starts with C/],
    ["a damaged address", () => "G" + "A".repeat(55), "6", /not valid/],
    ["the own address", () => signer.address, "6", /yourself/],
    ["zero", () => seller, "0", /more than zero/],
    ["more than there is", () => seller, "13", /balance is too low/],
  ])("refuses %s", async (_, student, amount, sentence) => {
    fakeHorizon({ accounts });
    fakeRpc({});
    await expect(settled(sendToStudent(session, student(), amount, TEST_ASSET))).rejects.toThrow(
      sentence,
    );
    expect(signer.signed).toHaveLength(0);
  });
});
