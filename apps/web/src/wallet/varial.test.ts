import { network, type PreparedInvocation } from "@arrivalpay/stellar";
import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it, vi } from "vitest";
import { connect, walletSigner, type WalletSdk } from "./varial.ts";

const ADDRESS = Keypair.random().publicKey();
const DECLINED = { code: -4, message: "The user rejected this request." };
const LOCKED = { code: -1, message: "internal wallet text" };
const prepared = { xdr: "AAAA" } as PreparedInvocation;

/** Answers like the extension does for someone who says yes to everything. */
function wallet(change: Partial<WalletSdk> = {}): WalletSdk {
  return {
    isConnected: () => Promise.resolve({ isConnected: true }),
    requestAccess: () => Promise.resolve({ address: ADDRESS }),
    getNetworkDetails: () => Promise.resolve({ networkPassphrase: network.passphrase }),
    signTransaction: vi.fn(() => Promise.resolve({ signedTxXdr: "BBBB" })),
    disconnect: () => Promise.resolve({}),
    ...change,
  };
}
const elsewhere = () => Promise.resolve({ networkPassphrase: "Another network" });

describe("connecting", () => {
  const xlmOf = () => Promise.resolve("12.5");

  it("gives the account and what it holds", async () => {
    expect(await connect(wallet(), xlmOf)).toEqual({
      phase: "connected",
      address: ADDRESS,
      xlm: "12.5",
    });
  });

  it("asks a missing wallet for nothing else, because it would never answer", async () => {
    const requestAccess = vi.fn();
    const sdk = wallet({
      isConnected: () => Promise.resolve({ isConnected: false }),
      requestAccess,
    });
    expect(await connect(sdk, xlmOf)).toEqual({ phase: "missing" });
    expect(requestAccess).not.toHaveBeenCalled();
  });

  it.each([DECLINED, LOCKED])("stops when the wallet does not say yes (%j)", async (error) => {
    const sdk = wallet({ requestAccess: () => Promise.resolve({ address: "", error }) });
    expect(await connect(sdk, xlmOf)).toEqual({ phase: "refused" });
  });

  it("does not take a wallet on another network", async () => {
    const sdk = wallet({ getNetworkDetails: elsewhere });
    expect(await connect(sdk, xlmOf)).toEqual({ phase: "wrong-network" });
  });

  it("is connected also when the balance cannot be read", async () => {
    const state = await connect(wallet(), () => Promise.reject(new Error("offline")));
    expect(state).toEqual({ phase: "connected", address: ADDRESS, xlm: undefined });
  });
});

describe("signing", () => {
  const signerOf = (sdk: WalletSdk) => walletSigner(ADDRESS, () => Promise.resolve(sdk));

  it("signs for Testnet and for the account of the demo", async () => {
    const sdk = wallet();
    expect(await signerOf(sdk).sign(prepared)).toBe("BBBB");
    expect(sdk.signTransaction).toHaveBeenCalledWith("AAAA", {
      networkPassphrase: network.passphrase,
      address: ADDRESS,
    });
  });

  it.each([
    ["is on another network", { getNetworkDetails: elsewhere }, /Switch it to Testnet/],
    [
      "shows another account",
      { requestAccess: () => Promise.resolve({ address: Keypair.random().publicKey() }) },
      /another account/,
    ],
    ["is gone", { isConnected: () => Promise.resolve({ isConnected: false }) }, /did not answer/],
    [
      "stays locked",
      { requestAccess: () => Promise.resolve({ address: "", error: LOCKED }) },
      /did not say yes/,
    ],
  ])("asks for no signature when the wallet %s", async (_what, change, sentence) => {
    const sdk = wallet(change);
    await expect(signerOf(sdk).check()).rejects.toThrow(sentence);
    await expect(signerOf(sdk).sign(prepared)).rejects.toThrow(sentence);
    expect(sdk.signTransaction).not.toHaveBeenCalled();
  });

  it("gives nothing back when the visitor refuses, and repeats no text of the wallet", async () => {
    const refuse = () => Promise.resolve({ signedTxXdr: "", error: LOCKED });
    const signing = signerOf(wallet({ signTransaction: refuse })).sign(prepared);
    await expect(signing).rejects.toThrow(/not signed/);
    await expect(signing).rejects.not.toThrow(/internal wallet text/);
  });
});
