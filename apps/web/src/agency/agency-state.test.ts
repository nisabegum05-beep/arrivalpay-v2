import { SHORT_TIMES, STANDARD_TIMES } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { type AgencyFacts, agencyView, withdrawalText } from "./agency-state.ts";

const UNIT = 10_000_000n;
const DAY = 86_400;
const NOW = 1_800_000_000;
const facts: AgencyFacts = {
  status: "Signed",
  agentPaidAt: 0,
  reserve: 100n * UNIT,
  openTotal: 25n * UNIT,
  own: 0n,
  times: STANDARD_TIMES,
  now: NOW,
};
const view = (change: Partial<AgencyFacts>) => agencyView({ ...facts, ...change });
const owed: Partial<AgencyFacts> = {
  status: "OwedToAgent",
  agentPaidAt: NOW,
  reserve: 75n * UNIT,
};
const tooLow = { reserve: 10n * UNIT, own: 90n * UNIT };

describe("what the agency reads", () => {
  it.each<[string, Partial<AgencyFacts>, string]>([
    [
      "nothing is promised",
      { status: undefined, openTotal: 0n },
      "100 is ready. Nothing is promised.",
    ],
    ["the money covers the promises", {}, "Your ready money covers every promise."],
    ["it does not", tooLow, "Your ready money is too low."],
    ["it paid a family", owed, "The school owes you 25."],
    [
      "the school has paid",
      { status: "Closed", agentPaidAt: NOW, openTotal: 0n },
      "Your money is back.",
    ],
  ])("when %s", (_when, change, title) => {
    expect(view(change).title).toBe(title);
  });

  it("says how much is missing", () => {
    expect(view(tooLow).text).toMatch(/25 is promised, and 10 is here/);
  });

  it("names the last day on which the school pays no fee", () => {
    expect(view(owed).text).toContain("22 Jan 2027");
  });

  it("names the seconds where the time limits are short", () => {
    const { text } = view({ ...owed, times: SHORT_TIMES });
    expect(text).toMatch(/without a fee for 15 seconds/);
  });

  it("is owed the late fee, too, once the time without a fee is over", () => {
    const { title, text } = view({ ...owed, now: NOW + 8 * DAY });
    expect(title).toBe("The school owes you 25.25.");
    expect(text).toMatch(/1 % is added/);
    expect(text).not.toMatch(/without a fee until/);
  });

  it("shows a late fee in what is ready again", () => {
    const back = { status: "Closed", agentPaidAt: NOW, openTotal: 0n } as const;
    expect(view({ ...back, reserve: 1_002_500_000n }).text).toContain("100.25");
  });

  it("can only add money that it has", () => {
    expect(view(tooLow).canAdd).toBe("90");
    expect(view({ ...tooLow, own: 0n }).canAdd).toBeUndefined();
    expect(view({}).canAdd).toBeUndefined();
  });
});

describe("taking money out", () => {
  const announced = {
    amount: 50n * UNIT,
    announcedAt: NOW,
    earliest: NOW + 21 * DAY,
    latest: NOW + 28 * DAY,
  };

  it("needs an announcement first", () => {
    expect(withdrawalText(null)).toMatch(/21 days before/);
    expect(withdrawalText(null)).toMatch(
      /Money for a proven refusal stays\. A promise without a proven refusal is not kept back\.$/,
    );
  });

  it("says from when until when", () => {
    const text = withdrawalText({ ...announced, state: "waiting" });
    expect(text).toMatch(/50 can leave from 5 Feb 2027 to 12 Feb 2027/);
  });
});
