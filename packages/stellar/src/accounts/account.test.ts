import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { accountFixture, assetFixture, TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { readAccount } from "./account.ts";

describe("account balances", () => {
  const address = Keypair.random().publicKey();
  it("never mistakes same-code tokens or pool shares for the configured asset", () => {
    const account = accountFixture(address);
    account.balances.push(assetFixture(Keypair.random().publicKey()));
    expect(readAccount(account, TEST_ASSET).assetAccess).toBe("missing");
    expect(readAccount(account, TEST_ASSET).assetBalance).toBeNull();
    account.balances.push(assetFixture(TEST_ASSET.issuer));
    expect(readAccount(account, TEST_ASSET).assetBalance).toBe("12.1234567");
  });
  it("separates issuer restrictions and exhausted receiving capacity", () => {
    const account = accountFixture(address);
    account.balances.push(assetFixture(TEST_ASSET.issuer, { is_authorized: false }));
    expect(readAccount(account, TEST_ASSET).assetAccess).toBe("restricted");
    account.balances[1] = assetFixture(TEST_ASSET.issuer, {
      balance: "999999.0000000",
      buying_liabilities: "1.0000000",
    });
    expect(readAccount(account, TEST_ASSET).assetAccess).toBe("full");
  });
});
