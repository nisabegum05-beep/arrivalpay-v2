import { Account, Contract, Keypair, StrKey } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeRpc } from "../../test/fixtures/fake-rpc.ts";
import { prepareInvocation } from "./invocations.ts";
import { sorobanServer } from "./rpc.ts";

const CONTRACT = StrKey.encodeContract(new Uint8Array(32).fill(1));
const operation = new Contract(CONTRACT).call("fixture");
const address = Keypair.random().publicKey();

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Every answer is used up in order, and the last one repeats. */
function accountAnswers(...answers: (Error | Account)[]) {
  fakeRpc({});
  return vi.spyOn(sorobanServer, "getAccount").mockImplementation(() => {
    const answer = answers.length > 1 ? answers.shift()! : answers[0]!;
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  });
}

describe("looking up the account before a call", () => {
  it("uses the answer that comes after a lost connection", async () => {
    const asked = accountAnswers(new Error("socket hang up"), new Account(address, "100"));
    const prepared = prepareInvocation("fixture", operation, address);
    prepared.catch(() => undefined);
    await vi.runAllTimersAsync();
    await expect(prepared).resolves.toMatchObject({ sourceAddress: address });
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it("says at once that the account does not exist when the server says so", async () => {
    const asked = accountAnswers(new Error(`Account not found: ${address}`));
    // No timer runs here, so an answer after a wait would never arrive.
    await expect(prepareInvocation("fixture", operation, address)).rejects.toMatchObject({
      code: "ACCOUNT_MISSING",
    });
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("does not call an account missing when no answer came at all", async () => {
    const asked = accountAnswers(new Error("socket hang up"));
    const prepared = prepareInvocation("fixture", operation, address);
    prepared.catch(() => undefined);
    await vi.runAllTimersAsync();
    await expect(prepared).rejects.toMatchObject({ code: "NETWORK" });
    expect(asked).toHaveBeenCalledTimes(5);
  });
});
