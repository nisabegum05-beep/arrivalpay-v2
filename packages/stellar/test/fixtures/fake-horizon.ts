import { Horizon } from "@stellar/stellar-sdk";
import { vi } from "vitest";
import { horizon } from "../../src/network/horizon.ts";
import { sorobanServer } from "../../src/network/rpc.ts";
import { accountFixture, assetFixture, TEST_ASSET } from "./stellar-account.ts";

export type Payment = {
  from: string;
  to: string;
  amount: string;
  /** The memo as hex. */
  memo?: string;
  hash?: string;
  /** Unix seconds. */
  at?: number;
  asset_issuer?: string;
};
const BASE_RESERVE = 5_000_000;
const SEQUENCE = 1000;
const now = () => Math.floor(Date.now() / 1000);

function recordOf({ memo, hash, at, ...payment }: Payment) {
  const bytes = Uint8Array.from(memo?.match(/../g) ?? [], (byte) => parseInt(byte, 16));
  const transaction = memo
    ? { memo_type: "hash", memo: btoa(String.fromCharCode(...bytes)) }
    : { memo_type: "none" };
  return {
    type: Horizon.HorizonApi.OperationResponseType.payment,
    asset_type: "credit_alphanum12",
    asset_code: TEST_ASSET.code,
    asset_issuer: TEST_ASSET.issuer,
    created_at: new Date((at ?? now()) * 1000).toISOString(),
    transaction_hash: hash ?? "ab".repeat(32),
    transaction: () => Promise.resolve(transaction),
    ...payment,
  };
}

/** An account that holds the test asset. */
export function holder(address: string, overrides: Parameters<typeof assetFixture>[1] = {}) {
  const account = accountFixture(address);
  account.balances.push(assetFixture(TEST_ASSET.issuer, overrides));
  return account;
}

/**
 * Stands in for Horizon. `payments` is newest first and is served in pages, like the real one.
 * From page `brokenPage` on there is no answer. `behind` is by how many ledgers it lags.
 */
export function fakeHorizon(state: {
  accounts?: Record<string, Horizon.AccountResponse>;
  payments?: Payment[];
  brokenPage?: number;
  behind?: () => number;
  /** The clock of the network in unix seconds, if it differs from this computer. */
  clock?: number;
  /** What the offers of the network would give now, one answer for each time it is asked. */
  offers?: string[][];
}) {
  const page = (records: Payment[], size: number, number: number): Promise<unknown> => {
    if (number === state.brokenPage) return Promise.reject(new Error("offline"));
    return Promise.resolve({
      records: records.slice(0, size).map(recordOf),
      next: () => page(records.slice(size), size, number + 1),
    });
  };
  const payments = vi.spyOn(horizon, "payments").mockImplementation(() => {
    let account = "";
    let size = 10;
    const builder = {
      forAccount: (address: string) => ((account = address), builder),
      limit: (records: number) => ((size = records), builder),
      order: () => builder,
      join: () => builder,
      call: () =>
        page(
          (state.payments ?? []).filter((p) => [p.from, p.to].includes(account)),
          size,
          1,
        ),
    };
    return builder as never;
  });
  const ledger = () => ({
    sequence: SEQUENCE - (state.behind?.() ?? 0),
    closed_at: new Date((state.clock ?? now()) * 1000).toISOString(),
    base_reserve_in_stroops: BASE_RESERVE,
  });
  vi.spyOn(horizon, "ledgers").mockImplementation(() => {
    const call = () => Promise.resolve({ records: [ledger()] });
    const builder = { order: () => builder, limit: () => builder, call };
    return builder as never;
  });
  vi.spyOn(sorobanServer, "getLatestLedger").mockResolvedValue({ sequence: SEQUENCE } as never);
  const offers = [...(state.offers ?? [[]])];
  vi.spyOn(horizon, "strictSendPaths").mockImplementation(() => {
    const amounts = (offers.length > 1 ? offers.shift() : offers[0]) ?? [];
    const records = amounts.map((destination_amount) => ({ destination_amount, path: [] }));
    return { call: () => Promise.resolve({ records }) } as never;
  });
  vi.spyOn(horizon, "fetchBaseFee").mockResolvedValue(100);
  vi.spyOn(horizon, "loadAccount").mockImplementation((address) => {
    const account = state.accounts?.[address];
    return account
      ? Promise.resolve(account)
      : Promise.reject(Object.assign(new Error("not found"), { response: { status: 404 } }));
  });
  return { payments };
}
