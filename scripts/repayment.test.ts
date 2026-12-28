import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { repayment, STANDARD_TIMES } from "@arrivalpay/stellar";
import { expect, it } from "vitest";

const rust = readFileSync(
  resolve(import.meta.dirname, "../contracts/arrivalpay/src/test/payments.rs"),
  "utf8",
);
/** The table of the contract test: seconds after the refund, the debt, and what is due. */
const TABLE = /fn repaying_the_agent_has_no_fee_until_the_grace_time_ends.*? in \[(.*?)\] \{/s;
const [, table = ""] = TABLE.exec(rust) ?? [];
const cases = [...table.matchAll(/\(([a-z0-9 +]+), ([\d_]+), ([\d_]+)\)/g)].map(
  ([, after, amount, due]) => ({
    after: after!
      .replace("grace", String(STANDARD_TIMES.lateGrace))
      .split(" + ")
      .reduce((sum, part) => sum + Number(part), 0),
    amount: BigInt(amount!.replaceAll("_", "")),
    due: BigInt(due!.replaceAll("_", "")),
  }),
);

it("names the sum that the contract takes, in every case of the contract test", () => {
  expect(cases).toHaveLength(5);
  expect(cases.some(({ amount, due }) => due > amount)).toBe(true);
  for (const { after, amount, due } of cases) {
    const agentPaidAt = 1_800_000_000;
    const now = agentPaidAt + after;
    expect(repayment({ amount, agentPaidAt }, STANDARD_TIMES, now)).toBe(due);
  }
});
