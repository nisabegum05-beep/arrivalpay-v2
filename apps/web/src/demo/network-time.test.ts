import { sorobanServer } from "@arrivalpay/stellar";
import { expect, it, vi } from "vitest";
import { networkTime } from "./network-time.ts";

it("is the time of the newest ledger, which the server sends as text", async () => {
  const ask = vi.spyOn(sorobanServer, "getTransaction").mockResolvedValue({
    status: "NOT_FOUND",
    latestLedgerCloseTime: "1800000015",
  } as never);
  expect(await networkTime()).toBe(1_800_000_015);
  expect(ask).toHaveBeenCalledOnce();
});

it("is never a guess when the server does not say it", async () => {
  vi.spyOn(sorobanServer, "getTransaction").mockResolvedValue({ status: "NOT_FOUND" } as never);
  await expect(networkTime()).rejects.toThrow(/time of the network/);
});
