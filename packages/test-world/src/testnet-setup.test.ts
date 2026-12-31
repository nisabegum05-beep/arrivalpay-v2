import { Keypair, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { network } from "@arrivalpay/stellar";
import { describe, expect, it, vi } from "vitest";
import { confirmed, SetupError } from "./confirmed.ts";
import { accountsTransaction, fundAccount } from "./testnet-setup.ts";

const answer = (status: number) => Promise.resolve(new Response("", { status }));

describe("friendbot", () => {
  it("is asked again before giving up", async () => {
    const download = vi.fn().mockReturnValueOnce(answer(503)).mockReturnValue(answer(200));
    await fundAccount("G", download, 0);
    expect(download).toHaveBeenCalledTimes(2);
  });

  it("has done its work when it says that the account is there already", async () => {
    const funded = { status: 400, detail: "account already funded to starting balance" };
    const download = vi
      .fn()
      .mockRejectedValueOnce(new Error("the answer was lost"))
      .mockResolvedValue(new Response(JSON.stringify(funded), { status: 400 }));
    await fundAccount("G", download, 0);
    expect(download).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["it refuses", () => answer(429), /HTTP 429/],
    ["it does not answer", () => Promise.reject(new Error("offline")), /no answer/],
  ])("gives one clear sentence when %s", async (_, download, reason) => {
    const error = await fundAccount("G", download, 0).catch((e: unknown) => e as Error);
    expect(error).toBeInstanceOf(SetupError);
    expect((error as Error).message).toMatch(reason);
    expect((error as Error).message).toMatch(/Friendbot.*Try again in a few minutes/);
  });
});

it("names the step and the transaction when a setup transaction did not succeed", () => {
  const failed = () =>
    confirmed("Creating the accounts", { hash: "ab", state: "failed", message: "It expired." });
  expect(failed).toThrow(SetupError);
  expect(failed).toThrow("Creating the accounts: It expired. Transaction ab");
});

it("creates every account, trustline and starting balance in one transaction", () => {
  const [funder, issuer, agent, family, checker] = Array.from({ length: 5 }, () =>
    Keypair.random(),
  );
  const xdr = accountsTransaction("7", {
    funder: funder!,
    issuer: issuer!,
    assetCode: "TESTUSD",
    holders: [
      { key: agent!, amount: "100" },
      { key: family!, amount: "0" },
    ],
    others: [checker!],
  });
  const transaction = TransactionBuilder.fromXDR(xdr, network.passphrase) as Transaction;
  const kinds = transaction.operations.map(({ type }) => type);
  expect(kinds).toEqual([
    ...Array<string>(4).fill("createAccount"),
    "changeTrust",
    "changeTrust",
    "payment",
  ]);
  expect(transaction.signatures).toHaveLength(4);
});
