import { RefundClient } from "@arrivalpay/stellar";
import { Keypair } from "@stellar/stellar-sdk";
import { beforeEach, expect, it, vi } from "vitest";
import { demoState, HASH } from "../testing/demo-state.ts";
import { memory } from "../testing/memory.ts";
import { SentenceError } from "./action.ts";
import { Demo } from "./demo.ts";
import { EXAMPLES } from "./examples.ts";
import { readFacts } from "./facts.ts";
import { newDemo } from "./new-demo.ts";
import { prepare } from "./prepare.ts";
import { repaidOf } from "./state.ts";
import { loadDemo } from "./storage.ts";

/** Everything that talks to the network. What is tested here is the order in which it is asked. */
vi.mock("./new-demo.ts", () => ({ newDemo: vi.fn() }));
vi.mock("./prepare.ts", () => ({ prepare: vi.fn(), openAccount: vi.fn() }));
vi.mock("./facts.ts", () => ({
  readFacts: vi.fn(),
  isPrepared: () => true,
  haveChanged: () => true,
}));

const wallet = Keypair.random().publicKey();
const people = ["family", "agent", "school", "checker 1", "checker 2", "checker 3", "student"];
const demo = (saved = loadDemo()) => new Demo(EXAMPLES.refused, vi.fn(), { wallet, saved });

beforeEach(() => {
  vi.stubGlobal("sessionStorage", memory());
  vi.mocked(prepare).mockReset().mockResolvedValue(undefined);
  vi.mocked(readFacts).mockResolvedValue(demoState().facts!);
  vi.mocked(newDemo).mockImplementation((_example, onStep) => {
    onStep("limit", HASH);
    const secrets = Object.fromEntries(people.map((who) => [who, Keypair.random().secret()]));
    const asset = { code: "TESTUSD", issuer: wallet };
    const made = { version: 2, example: "refused", contract: "C", asset, secrets } as const;
    return Promise.resolve({ ...made, sellers: {}, links: {} });
  });
});

it("asks a wallet again that has refused, although the agency has done its part", async () => {
  vi.mocked(prepare).mockRejectedValueOnce(new SentenceError("The transaction was not signed."));
  const tried = demo();
  await tried.setUp();
  expect(tried.state.setup).toEqual({
    phase: "failed",
    message: "The transaction was not signed.",
  });
  await tried.setUp();
  expect(prepare).toHaveBeenCalledTimes(2);
  expect(newDemo).toHaveBeenCalledOnce();
  expect(tried.state.setup.phase).toBe("ready");
});

it("prepares nothing again after a reload of a demo that was ready", async () => {
  await demo().setUp();
  const afterReload = demo();
  await afterReload.setUp();
  expect(prepare).toHaveBeenCalledOnce();
  expect(afterReload.state.setup.phase).toBe("ready");
});

it("still knows after a reload what the school has paid in all", async () => {
  const paid = { hash: "ef".repeat(32), state: "confirmed", value: 252_500_000n } as const;
  vi.spyOn(RefundClient.prototype, "pay").mockResolvedValue(paid);
  const first = demo();
  await first.setUp();
  expect(repaidOf(first.state)).toBeUndefined();
  await first.repay();
  expect(repaidOf(first.state)).toBe(252_500_000n);
  expect(repaidOf(demo().state)).toBe(252_500_000n);
});
