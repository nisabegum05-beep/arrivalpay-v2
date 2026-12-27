import { sourceId } from "@arrivalpay/core";
import { Asset, Keypair, xdr } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Call, fakeRpc } from "../../test/fixtures/fake-rpc.ts";
import {
  address,
  AGENT,
  bytes,
  CHECKERS,
  CONTRACT,
  FAMILY,
  FILE,
  i128,
  NUMBER,
  SETUP,
  struct,
  TIMES,
  TOKEN,
  u64,
  variant,
} from "../../test/fixtures/refund.ts";
import { TEST_ASSET } from "../../test/fixtures/stellar-account.ts";
import { sorobanServer } from "../network/rpc.ts";
import { checkFileOnChain } from "./check-file.ts";
import { readPendingWithdrawal } from "./pending-withdrawal.ts";
import { readPromise, readReserve, readSchool, readSetup, readTokenAsset } from "./reads.ts";

afterEach(() => vi.restoreAllMocks());

const PROMISE = {
  source: bytes(sourceId("xx-test")),
  family: address(FAMILY),
  amount: i128(250_000_000n),
  signed_at: u64(1_798_000_000),
  term_end: u64(1_830_000_000),
  agent_paid_at: u64(0),
  status: variant("Signed"),
};
const NO_SCHOOL = struct({ limit: i128(0n), open_total: i128(0n) });
const SCHOOL_RECORD = struct({ limit: i128(500_000_000n), open_total: i128(250_000_000n) });
const NOT_FOUND = { error: "HostError: Error(Contract, #102)" };

function contract(records: Record<string, xdr.ScVal | typeof NOT_FOUND>) {
  return fakeRpc({
    simulate: ({ method }: Call) => {
      const record = records[method]!;
      return record instanceof xdr.ScVal ? { value: record } : record;
    },
  });
}

describe("reading the contract", () => {
  it("returns typed records", async () => {
    contract({
      get_promise: struct(PROMISE),
      get_school: SCHOOL_RECORD,
      get_reserve: i128(5n),
      get_config: SETUP,
      name: xdr.ScVal.scvString(`${TEST_ASSET.code}:${TEST_ASSET.issuer}`),
    });
    expect(await readPromise(CONTRACT, FILE)).toEqual({
      source: sourceId("xx-test"),
      family: FAMILY,
      amount: 250_000_000n,
      signedAt: 1_798_000_000,
      termEnd: 1_830_000_000,
      agentPaidAt: 0,
      status: "Signed",
    });
    expect(await readSchool(CONTRACT, FILE.school)).toEqual({
      limit: 500_000_000n,
      openTotal: 250_000_000n,
    });
    expect(await readReserve(CONTRACT)).toBe(5n);
    expect(await readSetup(CONTRACT)).toMatchObject({
      token: TOKEN,
      agent: AGENT,
      checkers: CHECKERS,
      times: { withdrawNotice: 20, lateFeeBps: 100 },
    });
    expect(await readTokenAsset(TOKEN)).toEqual(TEST_ASSET);
  });

  it("gives null for a promise that does not exist, but not when the network fails", async () => {
    contract({ get_promise: NOT_FOUND });
    expect(await readPromise(CONTRACT, FILE)).toBeNull();
    contract({ get_promise: { error: "something else" } });
    await expect(readPromise(CONTRACT, FILE)).rejects.toThrow(/network rejected/);
  });

  it("does not believe a token that only claims to be an asset", async () => {
    const other = new Asset("TESTUSD", Keypair.random().publicKey());
    contract({ name: xdr.ScVal.scvString(`TESTUSD:${other.getIssuer()}`) });
    await expect(readTokenAsset(TOKEN)).rejects.toThrow(/not the contract of a Stellar asset/);
  });
});

describe("the family's file against the chain", () => {
  const check = (change: Record<string, xdr.ScVal> = {}) => {
    contract({ get_promise: struct({ ...PROMISE, ...change }), get_school: SCHOOL_RECORD });
    return checkFileOnChain(FILE);
  };

  it("finds nothing wrong with a matching promise", async () => {
    const { promise, mismatches } = await check();
    expect(mismatches).toEqual([]);
    expect(promise?.status).toBe("Signed");
  });

  it.each([
    ["office", { source: bytes(sourceId("yy-other")) }],
    ["family", { family: address(AGENT) }],
    ["amount", { amount: i128(1n) }],
    ["termEnd", { term_end: u64(1_830_000_001) }],
  ])("reports another %s", async (field, change) => {
    expect((await check(change)).mismatches.map((found) => found.field)).toEqual([field]);
  });

  it.each([
    ["code", SCHOOL_RECORD, /has not signed a promise with the code/],
    ["school", NO_SCHOOL, /does not know the school/],
  ])("reports a %s that the contract does not have", async (field, school, sentence) => {
    contract({ get_promise: NOT_FOUND, get_school: school });
    const { promise, mismatches } = await checkFileOnChain(FILE);
    expect(promise).toBeNull();
    expect(mismatches.map((found) => found.field)).toEqual([field]);
    expect(mismatches[0]!.message).toMatch(sentence);
    expect(mismatches[0]!.message).not.toContain(NUMBER);
  });

  it("does not call a failed check a mismatch", async () => {
    contract({ get_promise: { error: "something else" } });
    await expect(checkFileOnChain(FILE)).rejects.toThrow();
  });
});

describe("a pending withdrawal", () => {
  const ANNOUNCED_AT = 1_800_000_000;
  const announcement = struct({ amount: i128(400_000_000n), announced_at: u64(ANNOUNCED_AT) });

  /** The instance record as the network stores it, with the settings and maybe an announcement. */
  function instance(withdrawal?: xdr.ScVal) {
    const storage = [
      new xdr.ScMapEntry({ key: variant("Config"), val: struct(TIMES) }),
      ...(withdrawal ? [new xdr.ScMapEntry({ key: variant("Withdrawal"), val: withdrawal })] : []),
    ];
    const val = xdr.ScVal.scvContractInstance(
      new xdr.ScContractInstance({
        executable: xdr.ContractExecutable.contractExecutableWasm(new xdr.Hash(new Uint8Array(32))),
        storage,
      }),
    );
    const entry = xdr.LedgerEntryData.contractData(
      new xdr.ContractDataEntry({
        ext: xdr.ExtensionPoint.v0(),
        contract: address(CONTRACT).value as xdr.ScAddress,
        key: xdr.ScVal.scvLedgerKeyContractInstance(),
        durability: xdr.ContractDataDurability.persistent,
        val,
      }),
    );
    vi.spyOn(sorobanServer, "getContractData").mockResolvedValue({ val: entry } as never);
  }
  const at = (seconds: number) => readPendingWithdrawal(CONTRACT, ANNOUNCED_AT + seconds);

  it("is null when nothing is announced", async () => {
    instance();
    expect(await at(0)).toBeNull();
  });

  it("gives the amount and the times of an announcement", async () => {
    instance(announcement);
    expect(await at(19)).toEqual({
      amount: 400_000_000n,
      announcedAt: ANNOUNCED_AT,
      earliest: ANNOUNCED_AT + 20,
      latest: ANNOUNCED_AT + 620,
      state: "waiting",
    });
    expect((await at(20))?.state).toBe("open");
    expect((await at(620))?.state).toBe("open");
  });

  it("says when the time of an announcement is over", async () => {
    instance(announcement);
    expect((await at(621))?.state).toBe("over");
  });

  it("fails instead of saying that nothing is announced when the record cannot be read", async () => {
    vi.spyOn(sorobanServer, "getContractData").mockRejectedValue({ code: 404 });
    await expect(at(0)).rejects.toThrow(/could not be read/);
  });
});
