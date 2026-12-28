import { BASE_FEE, Contract, Keypair, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeRpc, testSigner } from "../../test/fixtures/fake-rpc.ts";
import { SigningSession } from "./session.ts";
import { network } from "./testnet.ts";

const CONTRACT = StrKey.encodeContract(new Uint8Array(32).fill(1));
const operation = new Contract(CONTRACT).call("fixture");
const run = async (session: SigningSession, feeLimit?: bigint) => {
  const result = session.run("fixture", operation, feeLimit);
  result.catch(() => undefined);
  await vi.runAllTimersAsync();
  return result;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("what is checked before the signature", () => {
  it("lets a good call through and returns its fee", async () => {
    fakeRpc({});
    const signer = testSigner();
    expect(await run(new SigningSession(signer))).toMatchObject({ state: "confirmed" });
    expect(signer.signed[0]).toMatchObject({ method: "fixture", fee: "0.0011000" });
  });

  it("offers a hundred times the lowest fee, because a full ledger leaves the lowest out", async () => {
    fakeRpc({ simulate: () => ({ fee: "1000" }) });
    const signer = testSigner();
    await run(new SigningSession(signer));
    const resources = 1_000;
    const offer = 100 * Number(BASE_FEE);
    const sent = TransactionBuilder.fromXDR(signer.signed[0]!.xdr, network.passphrase);
    expect(Number(sent.fee)).toBe(resources + offer);
  });

  it.each([
    ["the network is not Testnet", { passphrase: "Another network" }, /Testnet/],
    [
      "somebody else must sign",
      { simulate: () => ({ signer: "other" as const }) },
      /signature of another account/,
    ],
    ["the fee is above 1 XLM", { simulate: () => ({ fee: "10000000" }) }, /1\.00 XLM/],
    [
      "restoring archived data makes the fee too high",
      { simulate: () => ({ fee: "16000000", archived: true }) },
      /needs to be renewed.*refund record is still there/,
    ],
  ])("stops when %s", async (_, answers, sentence) => {
    const rpc = fakeRpc(answers);
    const signer = testSigner();
    await expect(run(new SigningSession(signer))).rejects.toThrow(sentence);
    expect(signer.signed).toHaveLength(0);
    expect(rpc.send).not.toHaveBeenCalled();
  });

  it("pays for restoring archived data when that stays under the limit", async () => {
    fakeRpc({ simulate: () => ({ fee: "9000000", archived: true }) });
    expect((await run(new SigningSession(testSigner()))).state).toBe("confirmed");
  });

  it("accepts a higher fee only with a limit that was given for this call", async () => {
    fakeRpc({ simulate: () => ({ fee: "20000000" }) });
    const session = new SigningSession(testSigner());
    expect((await run(session, 30_000_000n)).state).toBe("confirmed");
    await expect(run(session)).rejects.toThrow(/1\.00 XLM/);
  });

  it("asks again when the simulation was refused because of a full queue", async () => {
    let calls = 0;
    fakeRpc({ simulate: () => (++calls < 3 ? { error: "queue full" } : {}) });
    expect((await run(new SigningSession(testSigner()))).state).toBe("confirmed");
    fakeRpc({ simulate: () => ({ error: "queue full" }) });
    await expect(run(new SigningSession(testSigner()))).rejects.toThrow(/busy/);
  });

  it("sends nothing when the wallet refuses, fails or signs with another key", async () => {
    const rpc = fakeRpc({});
    const address = Keypair.random().publicKey();
    const refused = { address, sign: () => Promise.reject(new Error("internal wallet text")) };
    await expect(run(new SigningSession(refused))).rejects.toThrow(/not signed/);
    const other = { address, sign: testSigner().sign };
    const session = new SigningSession(other);
    await expect(run(session)).rejects.toThrow(/has not signed/);
    expect(session.unresolved).toBeUndefined();
    expect(rpc.send).not.toHaveBeenCalled();
  });
});

describe("when the server does not confirm the network", () => {
  /** Loads the modules again, as when the program has just started. */
  async function freshStart() {
    vi.resetModules();
    const { fakeRpc: answer, testSigner: signer } = await import("../../test/fixtures/fake-rpc.ts");
    const { SigningSession: Session } = await import("./session.ts");
    return { answer, session: () => new Session(signer()) };
  }

  it("says that nothing was signed if this is the start", async () => {
    const { answer, session } = await freshStart();
    answer({ passphrase: "Another network" });
    await expect(run(session())).rejects.toThrow(/Testnet\. Nothing was signed\.$/);
  });

  it.each(["SUCCESS", "FAILED"])(
    "speaks only of this step after a transaction with the result %s, also from another account",
    async (status) => {
      const { answer, session } = await freshStart();
      answer({ found: [{ status }] });
      await run(session());
      answer({ passphrase: "Another network" });
      const error = await run(session()).catch((e: unknown) => String(e));
      expect(error).toMatch(
        /This step was not signed\. .*completed before it stay on the chain\.$/,
      );
      expect(error).not.toMatch(/Nothing/);
    },
  );
});

describe("a transaction whose result is unknown", () => {
  const offline = [new Error("offline")];

  it("blocks the next one until its result is known", async () => {
    const rpc = fakeRpc({ found: offline });
    const signer = testSigner();
    const session = new SigningSession(signer);
    const first = await run(session);
    expect(first.state).toBe("pending");
    expect(session.unresolved?.hash).toBe(first.hash);

    await expect(run(session)).rejects.toThrow(first.hash);
    expect(signer.signed).toHaveLength(1);
    expect(rpc.send).toHaveBeenCalledTimes(1);

    fakeRpc({ found: [{ status: "SUCCESS" }] });
    expect((await run(session)).state).toBe("confirmed");
    expect(session.unresolved).toBeUndefined();
  });

  it("still blocks after a restart, when the caller has kept it", async () => {
    fakeRpc({ found: offline });
    const signer = testSigner();
    const expiresAt = Math.floor(Date.now() / 1000) + 60;
    const session = new SigningSession(signer, { hash: "cd".repeat(32), expiresAt });
    await expect(run(session)).rejects.toThrow(/not confirmed yet/);
    expect(signer.signed).toHaveLength(0);
  });

  it("allows only one call at a time", async () => {
    const rpc = fakeRpc({});
    const session = new SigningSession(testSigner());
    const results = Promise.allSettled([
      session.run("fixture", operation),
      session.run("fixture", operation),
    ]);
    await vi.runAllTimersAsync();
    expect((await results).map(({ status }) => status)).toEqual(["fulfilled", "rejected"]);
    expect(rpc.send).toHaveBeenCalledTimes(1);
  });
});
