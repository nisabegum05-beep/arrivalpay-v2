import { describe, expect, it } from "vitest";
import { loadDemo, openTransactions, saveDemo, type SavedDemo } from "./storage.ts";
import { trackedSigner } from "./tracked-signer.ts";

function memory(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}
const demo: SavedDemo = {
  version: 1,
  example: "refused",
  contract: "C",
  asset: { code: "TESTUSD", issuer: "G" },
  secrets: { family: "made-up" },
  file: "{}",
  log: [{ id: "claim", hash: "ab" }],
};
const prepared = {
  method: "settle",
  xdr: "AAAA",
  sourceAddress: "G1",
  hash: "ef".repeat(32),
  expiresAt: 1_800_000_180,
  fee: "0.1",
  expected: undefined,
};

describe("the saved demo", () => {
  it("comes back after a reload", () => {
    const store = memory();
    saveDemo(demo, store);
    expect(loadDemo(store)).toEqual(demo);
  });

  it.each(["", "{", "null", '{"version":0}', '{"version":1}'])(
    "ignores a damaged entry %j",
    (text) => {
      const store = memory();
      store.setItem("arrivalpay:demo", text);
      expect(loadDemo(store)).toBeUndefined();
    },
  );
});

describe("the open transaction", () => {
  it("is saved before the signed transaction is handed over", async () => {
    const store = memory();
    const open = openTransactions(store);
    const phases: string[] = [];
    const signer = trackedSigner(
      { address: "G1", sign: () => Promise.resolve("SIGNED") },
      ({ phase }) => phases.push(phase),
      open,
      () => "claim",
    );
    expect(open.of("G1")).toBeUndefined();
    expect(await signer.sign(prepared)).toBe("SIGNED");
    const { hash, expiresAt } = prepared;
    // Without the name, a refund found after a reload would be missing in the list of proofs.
    expect(open.of("G1")).toEqual({ id: "claim", hash, expiresAt });
    expect(open.of("G2")).toBeUndefined();
    expect(phases).toEqual(["signing", "sent"]);
  });

  it("is not saved when the person does not sign", async () => {
    const open = openTransactions(memory());
    const signer = trackedSigner(
      { address: "G1", sign: () => Promise.reject(new Error("no")) },
      () => undefined,
      open,
      () => "claim",
    );
    await expect(signer.sign(prepared)).rejects.toThrow("no");
    expect(open.of("G1")).toBeUndefined();
  });

  it("is forgotten once its result is known", () => {
    const open = openTransactions(memory());
    open.keep("G1", { id: "claim", hash: "aa", expiresAt: 1 });
    open.forget("G1");
    expect(open.of("G1")).toBeUndefined();
  });
});
