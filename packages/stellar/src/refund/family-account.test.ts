import { Account, MuxedAccount } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { ledgerAccount, ledgerTrustline } from "../../test/fixtures/ledger-entries.ts";
import { AGENT, CONTRACT, FAMILY, SCHOOL, TOKEN } from "../../test/fixtures/refund.ts";
import { accountFixture, assetFixture, TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { horizon } from "../network/horizon.ts";
import { sorobanServer } from "../network/rpc.ts";
import { checkFamilyAccount } from "./family-account.ts";

const school = SCHOOL.publicKey();
let loadAccount: MockInstance<typeof horizon.loadAccount>;
const AMOUNT = 250_000_000n;
const check = (family: string) =>
  checkFamilyAccount(family, {
    contract: CONTRACT,
    school,
    agent: AGENT,
    token: TOKEN,
    asset: TEST_ASSET,
    amount: AMOUNT,
  });

function holds(trustline?: Parameters<typeof assetFixture>[1], data: Record<string, string> = {}) {
  const account = accountFixture(FAMILY);
  if (trustline) account.balances.push(assetFixture(TEST_ASSET.issuer, trustline));
  Object.assign(account, { data_attr: data });
  loadAccount = vi.spyOn(horizon, "loadAccount").mockResolvedValue(account);
}
beforeEach(() => holds({}));
afterEach(() => vi.restoreAllMocks());

describe("the account that will receive a refund", () => {
  it("is accepted when it exists and has room for the amount", async () => {
    await expect(check(FAMILY)).resolves.toBeUndefined();
  });

  it.each([
    ["an M address", new MuxedAccount(new Account(FAMILY, "0"), "7").accountId(), /starts with M/],
    ["a contract", CONTRACT, /starts with C/],
    ["a typing error", FAMILY.slice(0, -1), /not a valid/],
    ["the school", school, /school/],
    ["the agent", AGENT, /agent/],
    ["the issuer of the asset", TEST_ASSET.issuer, /issuer/],
  ])("cannot be %s", async (_, address, sentence) => {
    await expect(check(address)).rejects.toThrow(sentence);
    expect(loadAccount).not.toHaveBeenCalled();
  });

  it("must exist", async () => {
    loadAccount.mockRejectedValue({ response: { status: 404 } });
    await expect(check(FAMILY)).rejects.toThrow(/does not exist/);
  });

  it("is still accepted while only Horizon has an outage", async () => {
    loadAccount.mockRejectedValue({ response: { status: 500 } });
    const entries = [ledgerAccount(FAMILY), ledgerTrustline(FAMILY)];
    vi.spyOn(sorobanServer, "getLedgerEntries").mockResolvedValue({ entries } as never);
    await expect(check(FAMILY)).resolves.toBeUndefined();
  });

  it("is not called missing when the network fails", async () => {
    loadAccount.mockRejectedValue(new TypeError("fetch failed"));
    vi.spyOn(sorobanServer, "getLedgerEntries").mockRejectedValue(new TypeError("fetch failed"));
    await expect(check(FAMILY)).rejects.toThrow(/Could not reach/);
  });

  it("needs a trustline that is open", async () => {
    holds();
    await expect(check(FAMILY)).rejects.toThrow(/no trustline/);
    holds({ is_authorized: false });
    await expect(check(FAMILY)).rejects.toThrow(/frozen/);
  });

  it("needs room for exactly the amount, counting open offers", async () => {
    const full = { limit: "100.0000000", balance: "70.0000000" };
    holds({ ...full, buying_liabilities: "5.0000000" });
    await expect(check(FAMILY)).resolves.toBeUndefined();
    holds({ ...full, buying_liabilities: "5.0000001" });
    await expect(check(FAMILY)).rejects.toThrow(/room/);
  });

  it("cannot be one that needs a memo, such as an exchange account", async () => {
    holds({}, { "config.memo_required": "MQ==" });
    await expect(check(FAMILY)).rejects.toThrow(/memo/);
    holds({}, { "config.memo_required": "MA==" });
    await expect(check(FAMILY)).resolves.toBeUndefined();
  });
});
