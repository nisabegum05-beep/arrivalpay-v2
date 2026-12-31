import { RefundClient } from "@arrivalpay/stellar";
import { Keypair } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { demoState, HASH } from "../testing/demo-state.ts";
import { memory } from "../testing/memory.ts";
import { readFacts } from "./facts.ts";

/** Everything that talks to the network, and the change of the page. */
vi.mock("./new-demo.ts", () => ({
  newDemo: () => {
    const who = ["family", "agent", "school", "checker 1", "checker 2", "checker 3", "student"];
    const secrets = Object.fromEntries(who.map((name) => [name, Keypair.random().secret()]));
    const asset = { code: "TESTUSD", issuer: Keypair.random().publicKey() };
    const made = { version: 2, example: "refused", contract: "C", asset, secrets };
    return Promise.resolve({ ...made, sellers: {}, links: {} });
  },
}));
vi.mock("./prepare.ts", () => ({ prepare: () => Promise.resolve(), openAccount: vi.fn() }));
vi.mock("./facts.ts", async (original) => ({
  ...(await original<typeof import("./facts.ts")>()),
  readFacts: vi.fn(),
  isPrepared: () => true,
}));
vi.mock("./kept.ts", async (original) => {
  const { Kept } = await original<typeof import("./kept.ts")>();
  vi.spyOn(Kept.prototype, "fileToSign").mockReturnValue({} as never);
  return { Kept };
});
const navigate = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock("../app/navigation.ts", () => ({ navigate, shownPage: () => ({ page: "family" }) }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("sessionStorage", memory());
});
afterEach(() => void vi.useRealTimers());

it("does not go on by itself after a reload, so that no step is sent twice", async () => {
  const unsigned = demoState({ promise: null, list: null }).facts!;
  vi.mocked(readFacts).mockResolvedValue(unsigned);
  const sign = vi.spyOn(RefundClient.prototype, "signPromise").mockImplementation(() => {
    vi.mocked(readFacts).mockResolvedValue(demoState().facts!);
    return Promise.resolve({ hash: HASH, state: "confirmed", value: undefined } as never);
  });
  const confirm = vi.spyOn(RefundClient.prototype, "confirmList").mockReturnValue(
    // The page is loaded again before the answer of the first checker comes.
    new Promise<never>(() => undefined),
  );
  const before = await import("./use-demo.ts");
  before.startDemo({ example: "refused", isPlayed: true });
  await vi.advanceTimersByTimeAsync(10_000);
  expect(navigate.mock.calls).toEqual([["/school"], ["/checkers"]]);
  expect(sign).toHaveBeenCalledOnce();
  expect(confirm).toHaveBeenCalledOnce();

  vi.resetModules();
  const { RefundClient: Reloaded } = await import("@arrivalpay/stellar");
  const sentAgain = (["signPromise", "confirmList", "settle"] as const).map((call) =>
    vi.spyOn(Reloaded.prototype, call).mockClear(),
  );
  const facts = await import("./facts.ts");
  vi.mocked(facts.readFacts).mockResolvedValue(demoState().facts!);
  const after = await import("./use-demo.ts");
  after.continueDemo();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(facts.readFacts).toHaveBeenCalled();
  for (const call of sentAgain) expect(call).not.toHaveBeenCalled();
  expect(navigate).toHaveBeenCalledTimes(2);
});
