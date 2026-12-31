import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RolePage } from "../app/route.ts";
import { demoState, HASH, paid, signed } from "../testing/demo-state.ts";
import type { ActionState } from "./action.ts";
import { canPlay, Play, type PlayedDemo, READING_MS } from "./play.ts";
import type { ActionId, DemoState } from "./state.ts";

const SETTLED: ActionState = { phase: "settled", hash: HASH };
/** What the chain says after each step of the refused example. */
const AFTER = {
  sign: { promise: signed },
  "checker 1": { confirmations: 1 },
  "checker 2": { confirmations: 2 },
  claim: { confirmations: 2, promise: paid },
};
type Step = keyof typeof AFTER;

/** A demo that answers at once, or with what `answers` says for a step. */
function played(answers: Partial<Record<Step, () => Promise<ActionState>>> = {}) {
  const sent: string[] = [];
  const act = async (id: Step) => {
    sent.push(id);
    const state = await (answers[id]?.() ?? Promise.resolve(SETTLED));
    if (state.phase !== "settled") return state;
    const log = [...demo.state.log, { id: id as ActionId, hash: HASH }];
    demo.state = { ...demoState(AFTER[id]), log };
    return state;
  };
  const demo: PlayedDemo & { state: DemoState } = {
    state: demoState({ promise: null, list: null }, { log: [] }),
    sign: () => act("sign"),
    confirm: (checker) => act(checker as Step),
    settle: (as) => act(as as Step),
  };
  const open = vi.fn((page: RolePage) => {
    sent.push(`open ${page}`);
    return Promise.resolve(true);
  });
  const play = new Play(demo, open, vi.fn());
  return { demo, play, open, sent };
}
const STEPS = ["open school", "sign", "open checkers", "checker 1"];
const ALL = [...STEPS, "open checkers", "checker 2", "open family", "claim"];

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("playing the demo for a visitor", () => {
  it("opens the page of each person and does the steps in their order", async () => {
    const { play, sent } = played();
    void play.run();
    await vi.runAllTimersAsync();
    expect(sent).toEqual(ALL);
    expect(play.view).toEqual({ phase: "over", text: "The family has its refund." });
  });

  it("says in one sentence what happens on each page", async () => {
    const { play } = played();
    const told: (string | undefined)[] = [];
    void play.run();
    for (let step = 0; step < 4; step++) {
      await vi.advanceTimersByTimeAsync(0);
      told.push(play.view?.text);
      await vi.advanceTimersByTimeAsync(READING_MS);
    }
    expect(told).toEqual([
      "The school signs: it owes the family 25 if the visa is refused.",
      "The first checker confirms the list.",
      "A second checker confirms the same list.",
      "The visa was refused. The agency's ready money pays the family its refund.",
    ]);
  });

  it("gives at most two seconds to read, and counts the time until the answer", async () => {
    expect(READING_MS).toBeLessThanOrEqual(2_000);
    const slow = () =>
      new Promise<ActionState>((resolve) => setTimeout(() => resolve(SETTLED), 5_000));
    const { play, sent } = played({ sign: slow });
    void play.run();
    await vi.advanceTimersByTimeAsync(4_999);
    expect(sent).toEqual(STEPS.slice(0, 2));
    await vi.advanceTimersByTimeAsync(1);
    expect(sent).toEqual(STEPS);
  });

  it.each<ActionState>([
    { phase: "failed", message: "The network did not take it." },
    { phase: "unknown", message: "Not confirmed yet.", hash: HASH },
  ])("stops when a step is $phase, and leaves the rest to the visitor", async (answer) => {
    const { play, sent } = played({ "checker 1": () => Promise.resolve(answer) });
    void play.run();
    await vi.runAllTimersAsync();
    expect(sent).toEqual(STEPS);
    expect(play.view).toBeUndefined();
  });

  it("sends nothing new after the visitor has stopped it, also while a step is on its way", async () => {
    const { play, sent } = played();
    void play.run();
    await vi.advanceTimersByTimeAsync(READING_MS - 1);
    play.stop();
    expect(play.view).toBeUndefined();
    await vi.runAllTimersAsync();
    expect(sent).toEqual(STEPS.slice(0, 2));
  });

  it("goes on from where the visitor has come", async () => {
    const { demo, play, sent } = played();
    demo.state = demoState({ confirmations: 1 });
    void play.run();
    await vi.runAllTimersAsync();
    expect(sent).toEqual(ALL.slice(4));
  });

  it("never repeats a confirmed step, although the chain is read a moment too early", async () => {
    const { demo, play, sent } = played();
    demo.state = demoState({ promise: null, list: null }, { log: [{ id: "sign", hash: HASH }] });
    void play.run();
    await vi.runAllTimersAsync();
    expect(sent).toEqual([]);
    expect(play.view).toBeUndefined();
  });

  it("stops when the visitor has left the pages of the people", async () => {
    const { play, open, sent } = played();
    open.mockResolvedValueOnce(false);
    void play.run();
    await vi.runAllTimersAsync();
    expect(sent).toEqual([]);
    expect(play.view).toBeUndefined();
  });

  it("does not begin when the demo could not be made ready", async () => {
    const { demo, play, sent } = played();
    demo.state = { ...demo.state, setup: { phase: "failed", message: "No answer." } };
    void play.run();
    await vi.runAllTimersAsync();
    expect(sent).toEqual([]);
  });

  it("plays only the refused visa, and never signs with a visitor's wallet", () => {
    expect(canPlay({ example: "refused", isPlayed: true })).toBe(true);
    expect(canPlay({ example: "refused" })).toBe(false);
    expect(canPlay({ example: "refused", isPlayed: true, wallet: "G" })).toBe(false);
    for (const example of ["approved", "too-low", "late"] as const)
      expect(canPlay({ example, isPlayed: true })).toBe(false);
  });
});
