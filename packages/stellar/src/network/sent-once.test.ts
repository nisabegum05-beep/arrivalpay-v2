import {
  Account,
  Contract,
  Keypair,
  Operation,
  StrKey,
  type Transaction,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeRpc, testSigner } from "../../test/fixtures/fake-rpc.ts";
import { SigningSession } from "./session.ts";
import { submitInvocation } from "./submission.ts";
import { network } from "./testnet.ts";
import { transactionHash } from "./transactions.ts";

const operation = new Contract(StrKey.encodeContract(new Uint8Array(32).fill(1))).call("pay");
const seconds = () => Math.floor(Date.now() / 1000);
const lost = () => Promise.reject(new TypeError("fetch failed"));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Like Stellar, it runs one transaction for each sequence number, whatever arrives after it. */
function fakeLedger() {
  const ranFor = new Map<string, string>();
  const payments: string[] = [];
  const arrive = (transaction: Transaction) => {
    const hash = transactionHash(transaction);
    if (ranFor.has(transaction.sequence))
      return { status: ranFor.get(transaction.sequence) === hash ? "DUPLICATE" : "ERROR" };
    ranFor.set(transaction.sequence, hash);
    payments.push(hash);
    return { status: "PENDING" };
  };
  const look = (hash: string) => ({
    status: payments.includes(hash) ? "SUCCESS" : "NOT_FOUND",
    latestLedgerCloseTime: String(seconds()),
    oldestLedgerCloseTime: String(seconds() - 86_400),
    resultXdr: { feeCharged: 100n },
  });
  return { arrive, look, payments };
}

/** `sends` says what happens to each try. The last one repeats. */
function connect(ledger: ReturnType<typeof fakeLedger>, sends: ((sent: Transaction) => unknown)[]) {
  const rpc = fakeRpc({});
  rpc.look.mockImplementation((hash) => Promise.resolve(ledger.look(hash) as never));
  rpc.send.mockImplementation((sent) => {
    const send = sends.length > 1 ? sends.shift()! : sends[0]!;
    return Promise.resolve(send(sent as Transaction)) as never;
  });
  return rpc;
}

describe("a payment whose sending got no answer", () => {
  const ledgers = { neverLeft: fakeLedger(), answerLost: fakeLedger(), late: fakeLedger() };

  it.each([
    ["never left this computer", ledgers.neverLeft, 2, [lost, ledgers.neverLeft.arrive]],
    [
      "arrived, and only the answer was lost",
      ledgers.answerLost,
      1,
      [(sent: Transaction) => (ledgers.answerLost.arrive(sent), lost())],
    ],
    [
      "arrives late, after it was sent again",
      ledgers.late,
      2,
      [
        (sent: Transaction) => (setTimeout(() => ledgers.late.arrive(sent), 60_000), lost()),
        ledgers.late.arrive,
      ],
    ],
  ])("is made once when it %s", async (_, ledger, tries, sends) => {
    const rpc = connect(ledger, sends);
    const signer = testSigner();
    const paid = new SigningSession(signer).run("pay", operation);
    await vi.runAllTimersAsync();
    expect((await paid).state).toBe("confirmed");
    expect(ledger.payments).toEqual([(await paid).hash]);
    expect(signer.signed).toHaveLength(1);
    const envelopes = rpc.send.mock.calls.map(([sent]) => sent.toXDR());
    expect(envelopes).toHaveLength(tries);
    expect(new Set(envelopes).size).toBe(1);
  });
});

describe("how long it goes on", () => {
  function signedFor(validSeconds: number) {
    const key = Keypair.random();
    const transaction = new TransactionBuilder(new Account(key.publicKey(), "1"), {
      fee: "100",
      networkPassphrase: network.passphrase,
    })
      .addOperation(Operation.manageData({ name: "fixture", value: "1" }))
      .setTimeout(validSeconds)
      .build();
    const xdr = transaction.toXDR();
    const expiresAt = Number(transaction.timeBounds!.maxTime);
    transaction.sign(key);
    return { xdr, sourceAddress: key.publicKey(), expiresAt, signed: transaction.toXDR() };
  }

  it("never sends an envelope again whose time is over", async () => {
    const ledger = fakeLedger();
    const start = seconds();
    const rpc = connect(ledger, [lost]);
    // The chain has not closed a ledger after the end yet, so only its own clock could say more.
    rpc.look.mockImplementation((hash) =>
      Promise.resolve({ ...ledger.look(hash), latestLedgerCloseTime: String(start) } as never),
    );
    const sentAt: number[] = [];
    rpc.send.mockImplementation(() => (sentAt.push(seconds()), lost()));
    const { signed, ...invocation } = signedFor(30);
    const result = submitInvocation(invocation, signed);
    await vi.runAllTimersAsync();
    expect((await result).state).toBe("pending");
    expect(sentAt.length).toBeGreaterThan(1);
    expect(Math.max(...sentAt)).toBeLessThan(invocation.expiresAt);
  });

  it("goes on looking after the last try, until the transaction can no longer run", async () => {
    const ledger = fakeLedger();
    const LATE_MS = 150_000;
    const rpc = connect(ledger, [
      (sent) => (setTimeout(() => ledger.arrive(sent), LATE_MS), lost()),
      lost,
    ]);
    const { signed, ...invocation } = signedFor(180);
    const result = submitInvocation(invocation, signed);
    await vi.runAllTimersAsync();
    expect((await result).state).toBe("confirmed");
    expect(rpc.send).toHaveBeenCalledTimes(5);
  });

  it("sends nothing again while the chain itself gives no answer", async () => {
    const rpc = connect(fakeLedger(), [lost]);
    rpc.look.mockImplementation(lost);
    const { signed, ...invocation } = signedFor(180);
    const result = submitInvocation(invocation, signed);
    await vi.runAllTimersAsync();
    expect((await result).state).toBe("pending");
    expect(rpc.send).toHaveBeenCalledTimes(1);
  });
});
