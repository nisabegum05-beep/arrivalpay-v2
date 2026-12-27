import { hexToBytes32, sourceId, promiseCode, readVisaList, type VisaList } from "@arrivalpay/core";
import { Keypair, xdr } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { type Call, callIn, fakeRpc, testSigner } from "../../test/fixtures/fake-rpc.ts";
import {
  bytes,
  CONTRACT,
  FAMILY,
  FILE,
  i128,
  NUMBER,
  OFFICE,
  SCHOOL,
  SETUP,
  TOKEN,
  variant,
} from "../../test/fixtures/refund.ts";
import { accountFixture, assetFixture, TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { horizon } from "../network/horizon.ts";
import { type CallResult, RefundClient } from "./client.ts";
import { checkRow } from "./reads.ts";

const school = SCHOOL.publicKey();
const key = { school, code: FILE.code };
const PERIOD = { start: 1_798_416_000, end: 1_798_502_400 };
let list: VisaList;
let loadAccount: MockInstance<typeof horizon.loadAccount>;
const readList = (text: string) => readVisaList(OFFICE, new TextEncoder().encode(text), PERIOD);

beforeEach(async () => {
  list = await readList(`${NUMBER} Refused\n00000017 Approved`);
  const family = accountFixture(FAMILY);
  family.balances.push(assetFixture(TEST_ASSET.issuer));
  loadAccount = vi.spyOn(horizon, "loadAccount").mockResolvedValue(family);
});
afterEach(() => vi.restoreAllMocks());

const answers = (value?: xdr.ScVal) => (call: Call) =>
  call.method === "get_config"
    ? { value: SETUP }
    : call.method === "name"
      ? { value: xdr.ScVal.scvString(`${TEST_ASSET.code}:${TEST_ASSET.issuer}`) }
      : { value };

/** Runs one action and returns the call that the wallet was asked to sign. */
async function sentCall(
  action: (client: RefundClient) => Promise<CallResult<unknown>>,
  value: xdr.ScVal = xdr.ScVal.scvVoid(),
) {
  fakeRpc({ simulate: answers(value), found: [{ status: "SUCCESS", value }] });
  const signer = testSigner(SCHOOL);
  const result = await action(new RefundClient(CONTRACT, signer));
  expect(signer.signed).toHaveLength(1);
  return { result, ...callIn(signer.signed[0]!.xdr) };
}
const raw = hexToBytes32;

describe("each call of the contract", () => {
  it.each<[string, (client: RefundClient) => Promise<CallResult<unknown>>, unknown[]]>([
    ["set_limit", (c) => c.setLimit(school, 500n), [school, 500n]],
    ["announce_withdraw", (c) => c.announceWithdraw(40n), [40n]],
    ["withdraw", (c) => c.withdraw(40n), [40n]],
    [
      "promise",
      (c) => c.signPromise(FILE),
      [school, raw(sourceId("xx-test")), raw(FILE.code), FAMILY, 250_000_000n, 1_830_000_000n],
    ],
    ["release", (c) => c.release(key, 250_000_000n), [school, raw(FILE.code), 250_000_000n]],
    ["expire", (c) => c.expire(key), [school, raw(FILE.code)]],
  ])("%s gets its arguments in order", async (method, action, args) => {
    const call = await sentCall(action);
    expect(call).toMatchObject({ contract: CONTRACT, method, args });
    expect(call.result).toMatchObject({ state: "confirmed", fee: "0.0001234" });
  });

  it("confirm_list sends the fingerprint and returns the list id", async () => {
    const { data } = list;
    const call = await sentCall((c) => c.confirmList(data), bytes(list.id));
    expect(call.args).toEqual([
      school,
      raw(data.source),
      raw(data.fileSha256),
      raw(data.root),
      BigInt(data.start),
      BigInt(data.end),
    ]);
    expect(call.result.value).toBe(list.id);
  });

  it("settle sends the row of the file with its proof and returns the new state", async () => {
    const call = await sentCall((c) => c.settle(FILE, list), variant("OwedToAgent"));
    const [, , number, salt, result, id, proof] = call.args;
    expect(new TextDecoder().decode(number as Uint8Array)).toBe(NUMBER);
    expect([salt, result, id]).toEqual([raw(FILE.salt), 2, raw(list.id)]);
    expect(proof).toHaveLength(1);
    expect(call.result.value).toBe("OwedToAgent");
  });

  it("pay shows the amount before the signature and returns what was paid", async () => {
    fakeRpc({
      simulate: answers(i128(252_500_000n)),
      found: [{ status: "SUCCESS", value: i128(252_500_000n) }],
    });
    const signer = testSigner(SCHOOL);
    const result = await new RefundClient(CONTRACT, signer).pay(key);
    expect(signer.signed[0]!.expected).toBe(252_500_000n);
    expect(callIn(signer.signed[0]!.xdr).args).toEqual([school, school, raw(FILE.code)]);
    expect(result.value).toBe(252_500_000n);
  });

  it("deposit is a plain transfer to the contract, sent to its token", async () => {
    const call = await sentCall((c) => c.deposit(1_000_000_000n));
    expect(call).toMatchObject({ contract: TOKEN, method: "transfer" });
    expect(call.args).toEqual([school, CONTRACT, 1_000_000_000n]);
  });

  it("check_row is only simulated", async () => {
    const rpc = fakeRpc({ simulate: answers(xdr.ScVal.scvBool(true)) });
    expect(await checkRow(CONTRACT, list, { number: NUMBER, result: "Refused" })).toBe(true);
    expect(rpc.simulate).toHaveBeenCalledTimes(1);
    expect(rpc.send).not.toHaveBeenCalled();
  });
});

describe("what never reaches the wallet", () => {
  async function refused(
    action: (client: RefundClient) => Promise<unknown>,
    signer = testSigner(SCHOOL),
  ) {
    fakeRpc({ simulate: answers() });
    const error = await action(new RefundClient(CONTRACT, signer)).catch(
      (e: unknown) => e as Error,
    );
    expect(signer.signed).toHaveLength(0);
    return (error as Error).message;
  }

  it("a decision for an application that is not in the list", async () => {
    const other = await readList("00000017 Refused");
    expect(await refused((c) => c.settle(FILE, other))).toMatch(/not in this list.*not a refusal/);
  });

  it("a promise of another school or for another contract", async () => {
    expect(await refused((c) => c.signPromise(FILE), testSigner(Keypair.random()))).toMatch(
      /school/,
    );
    const elsewhere = { ...FILE, contract: TOKEN };
    expect(await refused((c) => c.signPromise(elsewhere))).toMatch(/another contract/);
    expect(await refused((c) => c.settle(elsewhere, list))).toMatch(/another contract/);
  });

  it("a promise to a family account that cannot receive the money", async () => {
    loadAccount.mockResolvedValue(accountFixture(FAMILY));
    expect(await refused((c) => c.signPromise(FILE))).toMatch(/trustline/);
  });
});

it("keeps the number and the salt out of every error and every log", async () => {
  const logs = (["log", "error", "warn", "info", "debug"] as const).map((name) =>
    vi.spyOn(console, name).mockImplementation(() => undefined),
  );
  const leak = `HostError: Error(Contract, #111) args: [${NUMBER}, ${FILE.salt}]`;
  const outputs: string[] = [];
  const keep = (error: unknown) => {
    const { message, stack, cause } = error as Error;
    outputs.push(message, stack ?? "", JSON.stringify(cause ?? ""), JSON.stringify(error));
  };
  for (const error of [leak, leak.replace("(Contract, #111)", "(Budget, ExceededLimit)")]) {
    fakeRpc({ simulate: () => ({ error }) });
    const client = new RefundClient(CONTRACT, testSigner(SCHOOL));
    await client.settle(FILE, list).catch(keep);
    await checkRow(CONTRACT, list, { number: NUMBER, result: "Refused" }).catch(keep);
  }
  fakeRpc({ simulate: answers() });
  const wallet = { address: school, sign: () => Promise.reject(new Error(leak)) };
  await new RefundClient(CONTRACT, wallet).settle(FILE, list).catch(keep);
  await new RefundClient(CONTRACT, wallet)
    .settle(FILE, await readList("00000017 Refused"))
    .catch(keep);

  expect(outputs.length).toBe(6 * 4);
  for (const output of outputs) {
    expect(output).not.toContain(NUMBER);
    expect(output).not.toContain(FILE.salt);
  }
  for (const log of logs) expect(log).not.toHaveBeenCalled();
  expect(promiseCode(sourceId("xx-test"), NUMBER, FILE.salt)).toBe(FILE.code);
});
