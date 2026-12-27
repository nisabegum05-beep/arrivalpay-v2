import { hexToBytes32, type VisaResult } from "@arrivalpay/core";
import { nativeToScVal, xdr } from "@stellar/stellar-sdk";
import type { ContractSetup, ContractTimes } from "./reads.ts";

// How the contract expects its arguments.

const RESULT_NUMBER: Record<VisaResult, number> = { Approved: 1, Refused: 2 };

export const address = (value: string) => nativeToScVal(value, { type: "address" });
export const amount = (units: bigint) => nativeToScVal(units, { type: "i128" });
export const seconds = (value: number) => nativeToScVal(BigInt(value), { type: "u64" });
export const bytes32 = (hex: string) => nativeToScVal(hexToBytes32(hex), { type: "bytes" });
export const text = (value: string) =>
  nativeToScVal(new TextEncoder().encode(value), { type: "bytes" });
export const visaResult = (result: VisaResult) => number(RESULT_NUMBER[result]);
export const list = (values: xdr.ScVal[]) => xdr.ScVal.scvVec(values);

export function constructorArgs({ token, agent, checkers, times }: ContractSetup): xdr.ScVal[] {
  return [address(token), address(agent), list(checkers.map(address)), config(times)];
}

function config(times: ContractTimes): xdr.ScVal {
  const fields = {
    claim_window: seconds(times.claimWindow),
    late_fee_bps: number(times.lateFeeBps),
    late_grace: seconds(times.lateGrace),
    max_list_period: seconds(times.maxListPeriod),
    term_max: seconds(times.termMax),
    term_min: seconds(times.termMin),
    withdraw_notice: seconds(times.withdrawNotice),
    withdraw_window: seconds(times.withdrawWindow),
  };
  // The contract only accepts the fields in alphabetical order, which is the order above.
  return xdr.ScVal.scvMap(
    Object.entries(fields).map(
      ([name, val]) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(name), val }),
    ),
  );
}

function number(value: number): xdr.ScVal {
  return nativeToScVal(value, { type: "u32" });
}
