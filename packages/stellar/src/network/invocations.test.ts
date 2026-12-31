import { Contract, Keypair, StrKey, xdr } from "@stellar/stellar-sdk";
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
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Answer = () => Promise<Response>;
const offline: Answer = () => Promise.reject(new TypeError("fetch failed"));
const entries = (...found: { key: string; xdr: string }[]): Answer => {
  const result = { entries: found, latestLedger: 1 };
  return () => Promise.resolve(new Response(JSON.stringify({ result })));
};

/** The account as the ledger has it. */
function onTheLedger(): Answer {
  const accountId = Keypair.fromPublicKey(address).xdrAccountId();
  const account = new xdr.AccountEntry({
    accountId,
    balance: 1_000_000_000n,
    seqNum: 100n,
    numSubEntries: 0,
    inflationDest: null,
    flags: 0,
    homeDomain: "",
    thresholds: new Uint8Array([1, 0, 0, 0]),
    signers: [],
    ext: xdr.AccountEntryExt.v0(),
  });
  const key = xdr.LedgerKey.account(new xdr.LedgerKeyAccount({ accountId }));
  return entries({
    key: key.toXDR("base64"),
    xdr: xdr.LedgerEntryData.account(account).toXDR("base64"),
  });
}

/**
 * Only the connection is a stand-in for the account, and the SDK itself runs: it words a lost
 * connection as "Account not found", just like an account that nobody has opened.
 */
function connection(...answers: Answer[]) {
  fakeRpc({});
  vi.spyOn(sorobanServer, "getAccount").mockRestore();
  const asked = vi.fn(() => (answers.length > 1 ? answers.shift()! : answers[0]!)());
  vi.stubGlobal("fetch", asked);
  return asked;
}

async function prepare() {
  const prepared = prepareInvocation("fixture", operation, address);
  prepared.catch(() => undefined);
  await vi.runAllTimersAsync();
  return prepared;
}

describe("looking up the account before a call", () => {
  it("uses the answer that comes after a lost connection", async () => {
    connection(offline, offline, onTheLedger());
    await expect(prepare()).resolves.toMatchObject({ sourceAddress: address });
  });

  it("says at once that the account does not exist when the ledger has none", async () => {
    connection(entries());
    // No timer runs here, so an answer after a wait would never arrive.
    await expect(prepareInvocation("fixture", operation, address)).rejects.toMatchObject({
      code: "ACCOUNT_MISSING",
    });
  });

  it("does not call an account missing when no answer came at all", async () => {
    connection(offline);
    await expect(prepare()).rejects.toMatchObject({ code: "NETWORK" });
  });
});
