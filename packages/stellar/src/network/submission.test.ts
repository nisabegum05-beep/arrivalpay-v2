import { Account, Keypair, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeRpc } from "../../test/fixtures/fake-rpc.ts";
import { invocationStatus, submitInvocation } from "./submission.ts";
import { network } from "./testnet.ts";

const VALID_FOR = 180;
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function signedFixture() {
  const key = Keypair.random();
  const tx = new TransactionBuilder(new Account(key.publicKey(), "1"), {
    fee: "100",
    networkPassphrase: network.passphrase,
  })
    .addOperation(Operation.manageData({ name: "fixture", value: "1" }))
    .setTimeout(VALID_FOR)
    .build();
  const xdr = tx.toXDR();
  const expiresAt = Number(tx.timeBounds!.maxTime);
  tx.sign(key);
  return { prepared: { xdr, sourceAddress: key.publicKey(), expiresAt }, signed: tx.toXDR() };
}
async function submit() {
  const { prepared, signed } = signedFixture();
  const result = submitInvocation(prepared, signed);
  await vi.runAllTimersAsync();
  return { result: await result, signed };
}

it("preserves a transaction hash on transport loss instead of declaring a failed submission", async () => {
  const rpc = fakeRpc({
    sent: [new Error("socket dropped after broadcast")],
    found: [new Error("still offline")],
  });
  const { result } = await submit();
  expect(result.state).toBe("pending");
  expect(result.hash).toMatch(/^[a-f0-9]{64}$/);
  expect(rpc.send).toHaveBeenCalledTimes(1);
});

it("finds the result by hash after a lost connection, without sending again", async () => {
  const rpc = fakeRpc({
    sent: [new Error("socket dropped after broadcast")],
    found: [{ status: "NOT_FOUND" }, { status: "SUCCESS", fee: 1234n }],
  });
  const { result } = await submit();
  expect(result).toMatchObject({ state: "confirmed", fee: "0.0001234" });
  expect(rpc.send).toHaveBeenCalledTimes(1);
});

it("keeps looking while the transaction can still run, however often the network gives no answer", async () => {
  const noAnswer = Array.from({ length: 10 }, () => new Error("still offline"));
  const rpc = fakeRpc({ found: [...noAnswer, { status: "SUCCESS" }] });
  const { result } = await submit();
  expect(result.state).toBe("confirmed");
  expect(rpc.send).toHaveBeenCalledTimes(1);
});

it("looks on chain when the queue is full, and then sends the same envelope again", async () => {
  const rpc = fakeRpc({
    sent: [{ status: "TRY_AGAIN_LATER" }, { status: "TRY_AGAIN_LATER" }, { status: "PENDING" }],
    found: [{ status: "NOT_FOUND" }, { status: "NOT_FOUND" }, { status: "SUCCESS" }],
  });
  const { result, signed } = await submit();
  expect(result.state).toBe("confirmed");
  expect(rpc.send).toHaveBeenCalledTimes(3);
  for (const [transaction] of rpc.send.mock.calls) expect(transaction.toXDR()).toBe(signed);
  const [firstLook] = rpc.look.mock.invocationCallOrder;
  expect(firstLook).toBeLessThan(rpc.send.mock.invocationCallOrder[1]!);
});

it("does not send again when the queue was full but the transaction is on chain", async () => {
  const rpc = fakeRpc({ sent: [{ status: "TRY_AGAIN_LATER" }], found: [{ status: "SUCCESS" }] });
  expect((await submit()).result.state).toBe("confirmed");
  expect(rpc.send).toHaveBeenCalledTimes(1);
});

it("says that the network is busy when the queue stays full", async () => {
  const start = Math.floor(Date.now() / 1000);
  fakeRpc({
    sent: [{ status: "TRY_AGAIN_LATER" }],
    found: [{ status: "NOT_FOUND", closeTime: start }],
  });
  const { result } = await submit();
  expect(result.state).toBe("pending");
  expect(result.message).toMatch(/busy/);
});

it("fails at once only if the first answer is a rejection", async () => {
  const rejected = fakeRpc({ sent: [{ status: "ERROR" }] });
  expect((await submit()).result.state).toBe("failed");
  expect(rejected.look).not.toHaveBeenCalled();
});

it("does not trust a rejection of the second try, because the first may have run", async () => {
  fakeRpc({
    sent: [{ status: "TRY_AGAIN_LATER" }, { status: "ERROR" }],
    found: [{ status: "NOT_FOUND" }, { status: "SUCCESS" }],
  });
  expect((await submit()).result.state).toBe("confirmed");
});

it("reports a transaction that ran and failed", async () => {
  fakeRpc({ found: [{ status: "FAILED", fee: 500n }] });
  expect((await submit()).result).toMatchObject({ state: "failed", fee: "0.0000500" });
});

it("calls a missing transaction dead only after a ledger past its end time", async () => {
  const hash = "ab".repeat(32);
  const end = 1_800_000_000;
  for (const [closeTime, state] of [
    [end, "pending"],
    [end + 1, "failed"],
  ] as const) {
    fakeRpc({ found: [{ status: "NOT_FOUND", closeTime }] });
    expect((await invocationStatus(hash, end)).state).toBe(state);
  }
});
