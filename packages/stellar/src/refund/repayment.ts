import type { ContractTimes, RefundPromise } from "./reads.ts";

const BPS_IN_ONE = 10_000n;
type Debt = Pick<RefundPromise, "amount" | "agentPaidAt">;

/** Whether the time without a fee is over. `now` is the time of a ledger: the contract asks no other clock. */
export function isLate({ agentPaidAt }: Debt, { lateGrace }: ContractTimes, now: number): boolean {
  return now > agentPaidAt + lateGrace;
}

/**
 * What the school pays the agent back at this moment. The contract decides when the payment runs. This is
 * its rule, `late_fee` in payouts.rs, so that a screen can name the sum before anybody signs.
 */
export function repayment(debt: Debt, times: ContractTimes, now: number): bigint {
  if (!isLate(debt, times, now)) return debt.amount;
  return debt.amount + (debt.amount * BigInt(times.lateFeeBps)) / BPS_IN_ONE;
}
