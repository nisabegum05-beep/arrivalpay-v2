import { Account, Keypair, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { horizon } from "./horizon.ts";
import { sorobanServer } from "./rpc.ts";
import { network } from "./testnet.ts";

const offline = () => Promise.reject(new TypeError("fetch failed"));
const answer =
  (body: unknown, status = 200) =>
  () =>
    Promise.resolve(new Response(JSON.stringify(body), { status }));
const fees = answer({ last_ledger_base_fee: "100" });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Every answer is used up in order, and the last one repeats. */
function fakeFetch(...answers: (() => Promise<Response>)[]) {
  const asked = vi.fn(() => (answers.length > 1 ? answers.shift()! : answers[0]!)());
  vi.stubGlobal("fetch", asked);
  return asked;
}

async function settle<T>(request: Promise<T>): Promise<T> {
  request.catch(() => undefined);
  await vi.runAllTimersAsync();
  return request;
}

describe("a question that changes nothing", () => {
  it.each([
    ["the connection is lost", offline],
    ["the server is busy", answer({}, 429)],
    ["the server has a problem", answer({}, 503)],
  ])("is asked again when %s", async (_, first) => {
    const asked = fakeFetch(first, fees);
    expect(await settle(horizon.fetchBaseFee())).toBe(100);
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it("is asked again on the other server, too", async () => {
    const asked = fakeFetch(offline, answer({ result: { passphrase: network.passphrase } }));
    expect(await settle(sorobanServer.getNetwork())).toMatchObject({
      passphrase: network.passphrase,
    });
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it("is not repeated when the answer is that there is no such thing", async () => {
    const asked = fakeFetch(answer({ status: 404 }, 404));
    const search = horizon.transactions().transaction("ab".repeat(32)).call();
    await expect(settle(search)).rejects.toMatchObject({ response: { status: 404 } });
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("ends with the error of the last try when no answer comes", async () => {
    const asked = fakeFetch(offline);
    await expect(settle(horizon.fetchBaseFee())).rejects.toThrow();
    expect(asked).toHaveBeenCalledTimes(6);
  });
});

it("never repeats a request that sends a transaction", async () => {
  const key = Keypair.random();
  const transaction = new TransactionBuilder(new Account(key.publicKey(), "1"), {
    fee: "100",
    networkPassphrase: network.passphrase,
  })
    .addOperation(Operation.manageData({ name: "fixture", value: "1" }))
    .setTimeout(180)
    .build();
  transaction.sign(key);
  const asked = fakeFetch(offline);
  await expect(settle(sorobanServer.sendTransaction(transaction))).rejects.toThrow();
  expect(asked).toHaveBeenCalledTimes(1);
});
