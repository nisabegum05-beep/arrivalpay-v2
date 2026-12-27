import { createRefundFile, type VisaSource } from "@arrivalpay/core";
import { Asset, Keypair, nativeToScVal, StrKey, xdr } from "@stellar/stellar-sdk";
import { network } from "../../src/network/testnet.ts";
import { TEST_ASSET } from "./stellar-account.ts";

const account = () => Keypair.random().publicKey();
export const CONTRACT = StrKey.encodeContract(new Uint8Array(32).fill(1));
export const TOKEN = new Asset(TEST_ASSET.code, TEST_ASSET.issuer).contractId(network.passphrase);
export const AGENT = account();
export const SCHOOL = Keypair.random();
export const FAMILY = account();
export const CHECKERS = [account(), account(), account()];

export const OFFICE: VisaSource = {
  id: "xx-test",
  name: "Made-up visa office",
  country: "Testland",
  officialPage: null,
  numberPattern: "[0-9]{8}",
  reader: "plain-text",
  officeInFile: null,
  listType: "period",
  movesMoney: true,
};
export const NUMBER = "00000042";
export const FILE = createRefundFile(OFFICE, {
  contract: CONTRACT,
  school: SCHOOL.publicKey(),
  family: FAMILY,
  amount: 250_000_000n,
  number: NUMBER,
  termEnd: 1_830_000_000,
});

const symbol = (name: string) => xdr.ScVal.scvSymbol(name);
export const address = (value: string) => nativeToScVal(value, { type: "address" });
export const u64 = (value: number) => nativeToScVal(BigInt(value), { type: "u64" });
export const i128 = (value: bigint) => nativeToScVal(value, { type: "i128" });
export const variant = (name: string) => xdr.ScVal.scvVec([symbol(name)]);
export const bytes = (hex: string) =>
  nativeToScVal(Uint8Array.from(hex.match(/../g)!, (pair) => Number.parseInt(pair, 16)));
/** A Rust struct as the contract returns it. */
export const struct = (fields: Record<string, xdr.ScVal>) =>
  xdr.ScVal.scvMap(
    Object.entries(fields)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([name, val]) => new xdr.ScMapEntry({ key: symbol(name), val })),
  );

export const TIMES = {
  claim_window: u64(15),
  late_fee_bps: nativeToScVal(100, { type: "u32" }),
  late_grace: u64(15),
  max_list_period: u64(10),
  term_max: u64(3_600),
  term_min: u64(15),
  withdraw_notice: u64(20),
  withdraw_window: u64(600),
};
export const SETUP = struct({
  token: address(TOKEN),
  agent: address(AGENT),
  checkers: xdr.ScVal.scvVec(CHECKERS.map(address)),
  config: struct(TIMES),
});
