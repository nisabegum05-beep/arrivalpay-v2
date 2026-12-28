import { Keypair } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ledgerAccount, ledgerData, ledgerTrustline } from "../../test/fixtures/ledger-entries.ts";
import { accountFixture, TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { httpStatus } from "../errors/stellar-error.ts";
import { horizon } from "../network/horizon.ts";
import { sorobanServer } from "../network/rpc.ts";
import { accountRecord } from "./account-record.ts";
import { findAssetBalance, readAccount } from "./account.ts";

const ADDRESS = Keypair.random().publicKey();
const NO_ANSWER = Object.assign(new Error("Internal Server Error"), { response: { status: 500 } });
type Entry = ReturnType<typeof ledgerAccount>;

/** Horizon has no answer, and the ledger holds these entries. */
function onlyLedger(...entries: Entry[]) {
  vi.spyOn(horizon, "loadAccount").mockRejectedValue(NO_ANSWER);
  return vi
    .spyOn(sorobanServer, "getLedgerEntries")
    .mockResolvedValue({ entries, latestLedger: 600 } as never);
}
afterEach(() => vi.restoreAllMocks());

describe("an account", () => {
  it("comes from Horizon while Horizon answers", async () => {
    const ledger = onlyLedger();
    const account = accountFixture(ADDRESS);
    vi.spyOn(horizon, "loadAccount").mockResolvedValue(account);
    await expect(accountRecord(ADDRESS, TEST_ASSET)).resolves.toBe(account);
    expect(ledger).not.toHaveBeenCalled();
  });

  it("is missing when Horizon says so, and nobody else is asked", async () => {
    const ledger = onlyLedger(ledgerAccount(ADDRESS));
    vi.spyOn(horizon, "loadAccount").mockRejectedValue({ response: { status: 404 } });
    const error = await accountRecord(ADDRESS).catch((reason: unknown) => reason);
    expect(httpStatus(error)).toBe(404);
    expect(ledger).not.toHaveBeenCalled();
  });
});

describe("when Horizon has no answer", () => {
  it("reads the same account from the ledger, in one question", async () => {
    const ledger = onlyLedger(ledgerAccount(ADDRESS), ledgerTrustline(ADDRESS));
    const account = await accountRecord(ADDRESS, TEST_ASSET);
    expect(readAccount(account, TEST_ASSET)).toEqual({
      address: ADDRESS,
      xlm: "100.0000000",
      assetBalance: "12.5000000",
      assetLimit: "1000.0000000",
      assetAccess: "authorized",
      ledger: 500,
    });
    expect(ledger).toHaveBeenCalledTimes(1);
  });

  it("can build a transaction on it", async () => {
    onlyLedger(ledgerAccount(ADDRESS));
    const account = await accountRecord(ADDRESS);
    expect(account.accountId()).toBe(ADDRESS);
    expect(account.sequenceNumber()).toBe("77");
  });

  it("knows what the reserve and open offers keep back", async () => {
    onlyLedger(
      ledgerAccount(ADDRESS, { offers: [10_000_000n, 20_000_000n], sponsors: [1, 2] }),
      ledgerTrustline(ADDRESS, { offers: [30_000_000n, 40_000_000n] }),
    );
    const account = await accountRecord(ADDRESS, TEST_ASSET);
    expect(account).toMatchObject({ subentry_count: 3, num_sponsored: 1, num_sponsoring: 2 });
    expect(account.balances[0]).toMatchObject({
      asset_type: "native",
      buying_liabilities: "1.0000000",
      selling_liabilities: "2.0000000",
    });
    expect(findAssetBalance(account, TEST_ASSET)).toMatchObject({
      buying_liabilities: "3.0000000",
      selling_liabilities: "4.0000000",
    });
  });

  it("sees a missing and a frozen trustline", async () => {
    onlyLedger(ledgerAccount(ADDRESS));
    const without = await accountRecord(ADDRESS, TEST_ASSET);
    expect(readAccount(without, TEST_ASSET).assetAccess).toBe("missing");
    onlyLedger(ledgerAccount(ADDRESS), ledgerTrustline(ADDRESS, { flags: 2 }));
    const frozen = await accountRecord(ADDRESS, TEST_ASSET);
    expect(readAccount(frozen, TEST_ASSET).assetAccess).toBe("restricted");
  });

  it("sees that an account needs a memo", async () => {
    onlyLedger(ledgerAccount(ADDRESS), ledgerData(ADDRESS, "config.memo_required", "1"));
    const account = await accountRecord(ADDRESS);
    expect(account.data_attr["config.memo_required"]).toBe("MQ==");
  });

  it("says that an account is missing when the ledger has none", async () => {
    onlyLedger();
    const error = await accountRecord(ADDRESS).catch((reason: unknown) => reason);
    expect(httpStatus(error)).toBe(404);
  });

  it("passes on the first error when the ledger cannot be read either", async () => {
    onlyLedger().mockRejectedValue(new Error("offline"));
    await expect(accountRecord(ADDRESS)).rejects.toBe(NO_ANSWER);
  });
});
