import { describe, expect, it } from "vitest";
import { endOf, lineOf, poseOf, type Result } from "./results.ts";

/** The time stays in one piece when a line ends. */
const read = (result: Result) => lineOf(result).replaceAll("\u00a0", " ");
const at = "2026-12-27T21:03:00Z";
const states = (...all: Result["state"][]) => all.map((state) => ({ state }));

describe("lineOf", () => {
  it("shows the result, the amount and the time of the ledger", () => {
    expect(read({ state: "true", at, amount: "25", asset: "TESTUSD" })).toBe(
      "Correct · 25 test dollars · 27 Dec 2026, 21:03:00 UTC",
    );
    expect(read({ state: "true", at })).toBe("Correct · 27 Dec 2026, 21:03:00 UTC");
  });

  it("keeps the time in one piece when a line ends", () => {
    expect(lineOf({ state: "true", at }).split(" ")).toEqual([
      "Correct",
      "·",
      "27\u00a0Dec\u00a02026,\u00a021:03:00\u00a0UTC",
    ]);
  });

  it("shows no amount that is not proven", () => {
    expect(read({ state: "false", at, amount: "25", asset: "TESTUSD" })).toBe(
      "Does not match · 27 Dec 2026, 21:03:00 UTC",
    );
    expect(read({ state: "false" })).toBe("Does not match");
    expect(read({ state: "unknown", amount: "25", asset: "TESTUSD" })).toBe(
      "Stellar did not answer",
    );
  });
});

describe("endOf", () => {
  it.each([
    [states("true", "true"), "All 2 transactions match."],
    [states("true", "false"), "1 of 2 does not match."],
    [states("false", "false", "unknown"), "2 of 3 do not match."],
    [
      states("true", "unknown", "true"),
      "Stellar did not answer about 1 of 3. Try again in a minute.",
    ],
  ])("says what came out", (results, sentence) => {
    expect(endOf(results)).toBe(sentence);
  });

  it("never calls it a match when nobody answered", () => {
    expect(endOf(states("unknown", "unknown"))).not.toMatch(/match/);
  });
});

describe("the mouse", () => {
  it("waits, runs while it asks, and is glad only when everything matches", () => {
    expect(poseOf([], false)).toBe("ok");
    expect(poseOf(states("true"), true)).toBe("running");
    expect(poseOf(states("true", "true"), false)).toBe("thumbs-up");
  });

  it.each(["false", "unknown"] as const)("is not glad when one result is %s", (state) => {
    expect(poseOf(states("true", state), false)).toBe("worried");
  });
});
