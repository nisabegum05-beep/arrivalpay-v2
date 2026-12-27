import { Asset, type Horizon, TransactionBuilder } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeHorizon, holder } from "../../test/fixtures/fake-horizon.ts";
import { fakeRpc, testSigner } from "../../test/fixtures/fake-rpc.ts";
import { accountFixture, TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { horizon } from "../network/horizon.ts";
import { sorobanServer } from "../network/rpc.ts";
import { SigningSession } from "../network/session.ts";
import { network } from "../network/testnet.ts";
import { quoteSwap, swapXlm } from "./swap.ts";

let signer: ReturnType<typeof testSigner>;
let session: SigningSession;
/** An account with one trustline must keep 1.5 XLM. */
function account(xlm = "100.0000000"): Horizon.AccountResponse {
  const held = Object.assign(holder(signer.address), { subentry_count: 1 });
  held.balances[0] = { ...held.balances[0], balance: xlm } as never;
  return held;
}
const accounts = (one = account()) => ({ [signer.address]: one });
const quote = (xlm = "20") => quoteSwap(signer.address, xlm, TEST_ASSET);
async function settled<T>(call: Promise<T>): Promise<T> {
  call.catch(() => undefined);
  await vi.runAllTimersAsync();
  return call;
}

beforeEach(() => {
  vi.useFakeTimers();
  signer = testSigner();
  session = new SigningSession(signer);
  fakeRpc({});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a quote", () => {
  it("shows what is sent and the least that arrives, from the best offer", async () => {
    fakeHorizon({ accounts: accounts(), offers: [["4.0000000", "5.0000001", "4.5000000"]] });
    expect(await settled(quote())).toEqual({
      send: "20.0000000",
      asset: TEST_ASSET,
      expected: "5.0000001",
      // 2 % less, rounded down.
      atLeast: "4.9000000",
      fee: "0.0000100",
    });
  });

  it.each<[string, () => Horizon.AccountResponse, string[], RegExp]>([
    ["nobody offers the asset", () => account(), [], /Nobody offers TESTUSD/],
    ["the offer rounds down to nothing", () => account(), ["0.0000001"], /Nobody offers/],
    [
      "there is no trustline",
      () => accountFixture(signer.address),
      ["5.0000000"],
      /no trustline for TESTUSD/,
    ],
    [
      "the trustline is frozen",
      () => holder(signer.address, { is_authorized: false }),
      ["5.0000000"],
      /or it is frozen/,
    ],
    [
      "there is no room",
      () => {
        const full = holder(signer.address, { balance: "0.0000000", limit: "4.9999999" });
        return Object.assign(full, { subentry_count: 1 });
      },
      ["5.0000000"],
      /no room/,
    ],
  ])("is not given when %s", async (_, make, offer, sentence) => {
    fakeHorizon({ accounts: accounts(make()), offers: [offer] });
    await expect(settled(quote())).rejects.toThrow(sentence);
  });

  it("leaves the XLM that the account must keep, to the last unit", async () => {
    const offers = [["5.0000000"]];
    fakeHorizon({ accounts: accounts(account("21.5000099")), offers });
    await expect(settled(quote())).rejects.toThrow(/Keep enough XLM/);
    fakeHorizon({ accounts: accounts(account("21.5000100")), offers });
    expect((await settled(quote())).send).toBe("20.0000000");
  });

  it("says in plain words that the network cannot be reached", async () => {
    fakeHorizon({ accounts: accounts() });
    vi.spyOn(sorobanServer, "getLatestLedger").mockRejectedValue(new Error("ECONNRESET"));
    await expect(settled(quote())).rejects.toThrow(/Could not reach Stellar Testnet/);
  });

  it("refuses zero and an unusual fee", async () => {
    fakeHorizon({ accounts: accounts(), offers: [["5.0000000"]] });
    await expect(settled(quote("0"))).rejects.toThrow(/more than zero/);
    vi.spyOn(horizon, "fetchBaseFee").mockResolvedValue(100_001);
    await expect(settled(quote())).rejects.toThrow(/unusual fee/);
  });
});

describe("a swap", () => {
  it("sends exactly the XLM of the quote and lets the network refuse less than its minimum", async () => {
    fakeHorizon({ accounts: accounts(), offers: [["5.0000000"], ["4.9500000"]] });
    const shown = await settled(quote());
    expect((await settled(swapXlm(session, shown))).state).toBe("confirmed");
    const tx = TransactionBuilder.fromXDR(signer.signed[0]!.xdr, network.passphrase);
    expect(tx.operations).toHaveLength(1);
    expect(tx.operations[0]).toMatchObject({
      type: "pathPaymentStrictSend",
      sendAsset: Asset.native(),
      sendAmount: "20.0000000",
      destination: signer.address,
      destAsset: new Asset(TEST_ASSET.code, TEST_ASSET.issuer),
      destMin: "4.9000000",
    });
  });

  it.each([
    ["the rate became worse than the quote allows", ["4.8999999"], /rate has changed/],
    ["the offer is gone", [], /Nobody offers/],
  ])("is not signed when %s", async (_, later, sentence) => {
    fakeHorizon({ accounts: accounts(), offers: [["5.0000000"], later] });
    const shown = await settled(quote());
    await expect(settled(swapXlm(session, shown))).rejects.toThrow(sentence);
    expect(signer.signed).toHaveLength(0);
  });
});
