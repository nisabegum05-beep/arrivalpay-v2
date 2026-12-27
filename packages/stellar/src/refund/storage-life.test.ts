import { afterEach, expect, it, vi } from "vitest";
import { CONTRACT } from "../../test/fixtures/refund.ts";
import { sorobanServer } from "../network/rpc.ts";
import { codeKey, instanceKey, listKey, storedUntil } from "./storage-life.ts";

afterEach(() => vi.restoreAllMocks());
const HASH = "cd".repeat(32);
const NOW = 1_800_000_000;
const answer = (entries: object[]) =>
  vi
    .spyOn(sorobanServer, "getLedgerEntries")
    .mockResolvedValue({ entries, latestLedger: 1_000 } as never);

it("turns the last ledger of a record into a date", async () => {
  answer([{ liveUntilLedgerSeq: 1_000 + 17_280 }]);
  expect(await storedUntil(codeKey(HASH), NOW)).toBe(NOW + 86_400);
});

it("gives null for a record that is missing or archived", async () => {
  answer([]);
  expect(await storedUntil(instanceKey(CONTRACT), NOW)).toBeNull();
  answer([{ liveUntilLedgerSeq: 999 }]);
  expect(await storedUntil(listKey(CONTRACT, HASH), NOW)).toBeNull();
});

it("does not call a record missing when the server cannot be reached", async () => {
  vi.spyOn(sorobanServer, "getLedgerEntries").mockRejectedValue(new Error("offline"));
  await expect(storedUntil(codeKey(HASH), NOW)).rejects.toThrow(/Could not reach/);
});
