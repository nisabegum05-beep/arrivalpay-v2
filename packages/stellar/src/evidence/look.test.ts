import { Address, nativeToScVal } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { onStellar, readOperations } from "./look.ts";

const CONTRACT = "CB3K4ZN3KW5MFJ25QL44FTODP4MHI5NALNE5EUWPPJJVTNV5NRPON2T2";
const HASH = "a".repeat(64);
const parameters = [
  new Address(CONTRACT).toScVal(),
  nativeToScVal("settle", { type: "symbol" }),
  nativeToScVal(7),
].map((value) => ({ value: value.toXDR("base64") }));
const base = { transaction_successful: true, created_at: "2026-12-27T21:03:00Z" };
const settle = {
  ...base,
  type: "invoke_host_function",
  function: "HostFunctionTypeHostFunctionTypeInvokeContract",
  parameters,
  asset_balance_changes: [
    {
      type: "transfer",
      from: CONTRACT,
      to: "G",
      amount: "25.0000000",
      asset_type: "a",
      asset_code: "TESTUSD",
      asset_issuer: "I",
    },
  ],
};

describe("readOperations", () => {
  it("reads which contract was called, and the money that it moved", () => {
    expect(readOperations([settle])).toEqual({
      isSuccessful: true,
      at: base.created_at,
      calls: [{ contract: CONTRACT, name: "settle" }],
      moved: [{ amount: "25.0000000", asset: "TESTUSD", issuer: "I", from: CONTRACT, to: "G" }],
    });
  });

  it("reads payments and swaps", () => {
    const { moved, calls } = readOperations([
      { ...base, type: "payment", amount: "5.0000000", asset_type: "native", from: "A", to: "B" },
      {
        ...base,
        type: "path_payment_strict_send",
        amount: "4.9",
        asset_type: "a",
        asset_code: "USDC",
      },
      { ...base, type: "change_trust" },
    ]);
    expect(moved).toEqual([
      { amount: "5.0000000", asset: "XLM", from: "A", to: "B" },
      { amount: "4.9", asset: "USDC" },
    ]);
    expect(calls).toEqual([]);
  });

  it("finds no call where a contract was only put on the network", () => {
    const created = { ...settle, function: "HostFunctionTypeHostFunctionTypeCreateContractV2" };
    expect(readOperations([created]).calls).toEqual([]);
  });

  it("keeps a failed transaction apart, and takes an empty answer for none", () => {
    expect(readOperations([{ ...settle, transaction_successful: false }]).isSuccessful).toBe(false);
    expect(() => readOperations([])).toThrow();
  });
});

describe("onStellar", () => {
  afterEach(() => vi.unstubAllGlobals());
  const answer = (status: number, body: unknown = {}) =>
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(JSON.stringify(body), { status })));

  it("knows a transaction that does not exist from a network that does not answer", async () => {
    answer(404);
    expect(await onStellar(HASH)).toBeUndefined();
    for (const status of [429, 500, 503]) {
      answer(status);
      await expect(onStellar(HASH)).rejects.toThrow();
    }
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(onStellar(HASH)).rejects.toThrow();
  });

  it("asks one question for each transaction, and sends nothing", async () => {
    const asked: [string, RequestInit | undefined][] = [];
    vi.stubGlobal("fetch", (address: string, options?: RequestInit) => {
      asked.push([address, options]);
      return Promise.resolve(Response.json({ _embedded: { records: [settle] } }));
    });
    expect((await onStellar(HASH))?.calls).toEqual([{ contract: CONTRACT, name: "settle" }]);
    expect(asked).toHaveLength(1);
    expect(asked[0]![0]).toContain(`https://horizon-testnet.stellar.org/transactions/${HASH}/`);
    expect(asked[0]![1]?.method ?? "GET").toBe("GET");
  });
});
