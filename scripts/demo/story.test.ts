import { SorobanError } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { FeeBook, Story } from "./story.ts";

const HASH = "ab".repeat(32);
function start() {
  const lines: string[] = [];
  const fees = new FeeBook();
  const story = new Story("A made-up story", fees, (line) => lines.push(line));
  return { story, fees, output: () => lines.join("\n") };
}

describe("a step of the demo", () => {
  it("shows the link and books the fee once the transaction is confirmed", async () => {
    const { story, fees, output } = start();
    const sent = { hash: HASH, state: "confirmed" as const, fee: "0.0100000", value: 5n };
    expect(await story.sent("school", "The school pays", Promise.resolve(sent))).toBe(5n);
    expect(output()).toMatch(new RegExp(`The school pays\\n.*https://.*/tx/${HASH}`));
    expect(fees.lines().join("\n")).toMatch(/school +0\.0100000 XLM/);
  });

  it.each(["pending", "failed"] as const)(
    "stops at a %s transaction and never shows it as done",
    async (state) => {
      const { story, output } = start();
      const sent = { hash: HASH, state, message: "The reason." };
      const step = story.sent("school", "The school pays", Promise.resolve(sent));
      await expect(step).rejects.toThrow(/The school pays.*The reason\..*ab/s);
      expect(output()).not.toContain("The school pays");
    },
  );

  it("shows a blocked call only when it is the expected one", async () => {
    const { story, output } = start();
    const refusal = () => Promise.reject(new SorobanError("OLD_LIST", "The list is too old."));
    await story.blocked("An old list", "OLD_LIST", refusal());
    expect(output()).toMatch(/Blocked, as it should be: An old list\n +The list is too old\./);
    expect(output()).not.toMatch(/Refused|✗/);
    await expect(story.blocked("An old list", "INVALID_PROOF", refusal())).rejects.toThrow(
      "The list is too old.",
    );
    await expect(story.blocked("A bad row", "INVALID_PROOF", Promise.resolve())).rejects.toThrow(
      /A bad row.*should have been blocked/,
    );
  });

  it("stops when a balance is not the expected one", () => {
    const { story, output } = start();
    const before = { family: "0.00", reserve: "100.00", school: "100.00", agent: "0.00" };
    story.money(before, before);
    story.money({ ...before, family: "25.00", reserve: "75.00" }, { family: "25.00" });
    expect(output()).toMatch(
      /family 0\.00 → 25\.00 +reserve 100\.00 → 75\.00 +school 100\.00 +agent 0\.00$/,
    );
    expect(() => story.money(before, { family: "25.00" })).toThrow(/family.*0\.00.*25\.00/);
  });
});

it("keeps the fees of the setup apart from daily use", () => {
  const fees = new FeeBook();
  fees.add("setup", "deployer", "40.0000001");
  fees.add("daily", "school", "0.1000000");
  fees.add("daily", "school", "0.0500000");
  const text = fees.lines().join("\n");
  expect(text).toMatch(/Setup[^]*deployer +40\.0000001 XLM[^]*Daily use[^]*school +0\.1500000 XLM/);
  expect(text).toMatch(/total +0\.1500000 XLM/);
});

it("shows a balance without an arrow when it did not change or was not shown before", () => {
  const { story, output } = start();
  story.money({ family: "25.00" }, {});
  story.money({ student: "0.00" }, {});
  expect(output()).toMatch(/student 0\.00$/);
  expect(output()).not.toContain("→");
});

it("books the first payments apart from the contract", async () => {
  const fees = new FeeBook();
  const story = new Story("First days", fees, () => undefined, "firstDays");
  const sent = { hash: HASH, state: "confirmed" as const, fee: "0.0000100" };
  await story.sent("family", "The family pays", Promise.resolve(sent));
  const [refunds, firstDays] = fees.lines().join("\n").split("First days");
  expect(refunds).toMatch(/family +0\.0000000 XLM/);
  expect(firstDays).toMatch(/family +0\.0000100 XLM\n +student +0\.0000000 XLM/);
});

it("names every party in daily use, also the family that pays nothing", () => {
  const fees = new FeeBook();
  fees.add("daily", "checker 1", "0.2000000");
  fees.add("daily", "school", "0.1000000");
  const daily = fees.lines().join("\n").split("Daily use")[1]!;
  expect(daily).toMatch(
    /family +0\.0000000 XLM\n +school +0\.1.*\n +agent +0\.0000000 XLM\n +checker 1 +0\.2.*\n +checker 2 +0\.0/,
  );
  expect(daily).toMatch(/caller of settle +0\.0000000 XLM/);
});
