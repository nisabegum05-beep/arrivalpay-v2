import type { ContractTimes } from "./reads.ts";

const HOUR = 3_600;
const DAY = 24 * HOUR;

/** For real use. */
export const STANDARD_TIMES: ContractTimes = {
  lateGrace: 7 * DAY,
  lateFeeBps: 100,
  withdrawNotice: 21 * DAY,
  withdrawWindow: 7 * DAY,
  termMin: 270 * DAY,
  termMax: 365 * DAY,
  claimWindow: 30 * DAY,
  maxListPeriod: 14 * DAY,
};

/** The same contract with short time limits, to show on Testnet the rules that wait for days. */
export const SHORT_TIMES: ContractTimes = {
  lateGrace: 15,
  lateFeeBps: 100,
  withdrawNotice: 20,
  withdrawWindow: 600,
  termMin: 15,
  termMax: HOUR,
  claimWindow: 15,
  maxListPeriod: 10,
};
