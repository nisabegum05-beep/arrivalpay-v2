import { SorobanError } from "@arrivalpay/stellar";
import { describe, expect, it } from "vitest";
import { type ActionState, isBusy, progressText, runAction, SentenceError } from "./action.ts";

const HASH = "cd".repeat(32);
async function phasesOf(call: () => Promise<never> | Promise<object>, open?: string) {
  const seen: ActionState[] = [];
  await runAction(
    call as never,
    (state) => seen.push(state),
    () => open,
  );
  return seen;
}

describe("an action that sends a transaction", () => {
  it("is settled only when the network confirmed it", async () => {
    const seen = await phasesOf(() => Promise.resolve({ hash: HASH, state: "confirmed" }));
    expect(seen).toEqual([{ phase: "preparing" }, { phase: "settled", hash: HASH }]);
  });

  it("does not call an unknown result a failure", async () => {
    const seen = await phasesOf(() =>
      Promise.resolve({ hash: HASH, state: "pending", message: "Not confirmed yet." }),
    );
    expect(seen.at(-1)).toEqual({ phase: "unknown", hash: HASH, message: "Not confirmed yet." });
  });

  it("shows the sentence of the network when it failed", async () => {
    const seen = await phasesOf(() =>
      Promise.resolve({ hash: HASH, state: "failed", message: "Nothing changed." }),
    );
    expect(seen.at(-1)).toEqual({ phase: "failed", hash: HASH, message: "Nothing changed." });
  });

  it("shows a known error as it is", async () => {
    const error = new SorobanError("WALLET_REJECTED", "Not signed. Nothing was sent.");
    const seen = await phasesOf(() => Promise.reject(error));
    expect(seen.at(-1)).toEqual({ phase: "failed", message: "Not signed. Nothing was sent." });
  });

  it("shows a sentence of this website as it is", async () => {
    const seen = await phasesOf(() => Promise.reject(new SentenceError("This link is too old.")));
    expect(seen.at(-1)).toEqual({ phase: "failed", message: "This link is too old." });
  });

  it("stays unknown while an earlier transaction is still open", async () => {
    const error = new SorobanError("NOT_CONFIRMED", "Your earlier transaction is not confirmed.");
    const seen = await phasesOf(() => Promise.reject(error), HASH);
    expect(seen.at(-1)).toMatchObject({ phase: "unknown", hash: HASH });
  });

  it("never repeats the text of an unexpected error, which can hold private data", async () => {
    const seen = await phasesOf(() => Promise.reject(new Error("00000042 salt")));
    expect(JSON.stringify(seen)).not.toMatch(/00000042|salt/);
    expect(seen.at(-1)).toMatchObject({ phase: "failed" });
  });
});

describe("the pressed button", () => {
  it.each<[ActionState, boolean, RegExp]>([
    [{ phase: "preparing" }, true, /^Preparing/],
    [{ phase: "signing", fee: "0.1" }, true, /^Waiting for the signature/],
    [{ phase: "sent", hash: HASH }, true, /^Sent\. Waiting for Stellar/],
    [{ phase: "unknown", hash: HASH, message: "" }, false, /^$/],
    [{ phase: "idle" }, false, /^$/],
  ])("in the state %o", (state, busy, text) => {
    expect(isBusy(state)).toBe(busy);
    expect(progressText(state) ?? "").toMatch(text);
  });
});
