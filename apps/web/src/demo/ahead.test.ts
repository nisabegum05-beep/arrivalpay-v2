import { Keypair } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Start } from "../examples/cards.ts";
import { demoState, HASH } from "../testing/demo-state.ts";
import { memory } from "../testing/memory.ts";
import type { SavedDemo } from "./storage.ts";

/** Everything that talks to the network. What is tested here is when it is asked, and how often. */
const { newDemo, prepare, readFacts, shown } = vi.hoisted(() => ({
  newDemo: vi.fn<() => Promise<unknown>>(),
  prepare: vi.fn<() => Promise<void>>(),
  readFacts: vi.fn<() => Promise<unknown>>(),
  shown: { page: "home" },
}));
vi.mock("./new-demo.ts", () => ({ newDemo }));
vi.mock("./prepare.ts", () => ({ prepare, openAccount: vi.fn() }));
vi.mock("./facts.ts", async (original) => ({
  ...(await original<typeof import("./facts.ts")>()),
  readFacts,
  isPrepared: () => true,
}));
vi.mock("./kept.ts", async (original) => {
  const { Kept } = await original<typeof import("./kept.ts")>();
  vi.spyOn(Kept.prototype, "fileToSign").mockReturnValue({} as never);
  return { Kept };
});
vi.mock("../app/navigation.ts", () => ({
  navigate: (address: string) => {
    shown.page = address.slice(1);
    return Promise.resolve();
  },
  shownPage: () => shown,
}));

const PEOPLE = ["family", "agent", "school", "checker 1", "checker 2", "checker 3", "student"];
const wallet = Keypair.random().publicKey();
const unsigned = () => demoState({ promise: null, list: null }).facts!;
const settle = () => vi.advanceTimersByTimeAsync(100);
const saved = () =>
  JSON.parse(sessionStorage.getItem("arrivalpay:demo") ?? "null") as SavedDemo | null;
let made = 0;

/** This tab, as it is after the page was opened or loaded again. */
async function openTab() {
  vi.resetModules();
  const { RefundClient } = await import("@arrivalpay/stellar");
  const calls = (["signPromise", "confirmList", "settle"] as const).map((call) =>
    vi.spyOn(RefundClient.prototype, call).mockResolvedValue({
      hash: HASH,
      state: "failed",
      message: "Not in this test.",
    } as never),
  );
  const tab = await import("./use-demo.ts");
  const press = (start: Start) => {
    shown.page = "family";
    tab.startDemo(start);
    return settle();
  };
  return { ...tab, press, sent: () => calls.flatMap(({ mock }) => mock.calls).length };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("sessionStorage", memory());
  shown.page = "home";
  made = 0;
  prepare.mockReset().mockResolvedValue(undefined);
  readFacts.mockReset().mockImplementation(() => Promise.resolve(unsigned()));
  newDemo.mockReset().mockImplementation(() => {
    const secrets = Object.fromEntries(PEOPLE.map((who) => [who, Keypair.random().secret()]));
    const asset = { code: "TESTUSD", issuer: wallet };
    const contract = `C${++made}`;
    const demo = { version: 2, example: "refused", contract, asset, secrets };
    return Promise.resolve({ ...demo, sellers: {}, links: {} });
  });
});
afterEach(() => void vi.useRealTimers());

it("sends no promise, no check and no refund before the visitor presses", async () => {
  const { getReady, sent } = await openTab();
  getReady();
  await vi.advanceTimersByTimeAsync(20 * 60_000);
  expect(prepare).toHaveBeenCalledOnce();
  expect(sent()).toBe(0);
});

it("is used by both buttons of the refused example, and nothing is made twice", async () => {
  for (const isPlayed of [true, undefined]) {
    vi.stubGlobal("sessionStorage", memory());
    shown.page = "home";
    made = 0;
    const { getReady, press, sent } = await openTab();
    getReady();
    await settle();
    expect(saved()).toBeNull();
    await press({ example: "refused", isPlayed });
    expect(made).toBe(1);
    expect(saved()).toMatchObject({ contract: "C1", isReady: true });
    expect(sent()).toBe(isPlayed ? 1 : 0);
  }
});

it("goes on with a preparation that still runs", async () => {
  let finish = () => {};
  prepare.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  const { getReady, press, sent } = await openTab();
  getReady();
  await settle();
  await press({ example: "refused", isPlayed: true });
  expect(saved()).toMatchObject({ contract: "C1" });
  expect(sent()).toBe(0);
  finish();
  await settle();
  expect(made).toBe(1);
  expect(prepare).toHaveBeenCalledOnce();
  expect(sent()).toBe(1);
});

it("keeps the transaction that is on its way when the visitor presses", async () => {
  prepare.mockReturnValueOnce(new Promise(() => undefined));
  const { getReady, press } = await openTab();
  getReady();
  await settle();
  sessionStorage.setItem("arrivalpay:open:G", "{}");
  await press({ example: "refused" });
  expect(sessionStorage.getItem("arrivalpay:open:G")).toBe("{}");
});

it("begins once in a tab, also after the page was loaded again", async () => {
  const first = await openTab();
  first.getReady();
  first.getReady();
  await settle();
  const second = await openTab();
  second.getReady();
  await settle();
  expect(made).toBe(1);
});

it("does not begin beside a demo that runs or is saved, or on another page", async () => {
  shown.page = "school";
  const { getReady, press } = await openTab();
  getReady();
  await settle();
  expect(made).toBe(0);
  await press({ example: "approved" });
  shown.page = "home";
  getReady();
  await settle();
  expect(made).toBe(1);
  const afterReload = await openTab();
  afterReload.getReady();
  await settle();
  expect(made).toBe(1);
});

it.each<Start>([
  { example: "refused", wallet },
  { example: "approved" },
  { example: "too-low" },
  { example: "late" },
])("is not used for $example with the wallet $wallet", async (start) => {
  const { getReady, press } = await openTab();
  getReady();
  await settle();
  await press(start);
  expect(made).toBe(2);
  expect(saved()).toMatchObject({ contract: "C2" });
});

it("is silent when it fails, and then the button does everything from the start", async () => {
  newDemo.mockRejectedValueOnce(new Error("Friendbot is busy"));
  const { getReady, press, sent } = await openTab();
  getReady();
  await settle();
  expect(saved()).toBeNull();
  await press({ example: "refused", isPlayed: true });
  expect(newDemo).toHaveBeenCalledTimes(2);
  expect(saved()).toMatchObject({ contract: "C1", isReady: true });
  expect(sent()).toBe(1);
});

it("reads the chain and its clock again when the visitor presses", async () => {
  const { getReady, press } = await openTab();
  getReady();
  await vi.advanceTimersByTimeAsync(10 * 60_000);
  const before = readFacts.mock.calls.length;
  await press({ example: "refused" });
  expect(readFacts.mock.calls.length).toBe(before + 1);
  expect(made).toBe(1);
});

it("is thrown away when the chain cannot be read, and the button starts from the beginning", async () => {
  const { getReady, press, sent } = await openTab();
  getReady();
  await settle();
  readFacts.mockRejectedValueOnce(new Error("no answer"));
  await press({ example: "refused", isPlayed: true });
  expect(made).toBe(2);
  expect(saved()).toMatchObject({ contract: "C2", isReady: true });
  expect(sent()).toBe(1);
});

it("is thrown away after half an hour", async () => {
  const { getReady, press } = await openTab();
  getReady();
  await vi.advanceTimersByTimeAsync(30 * 60_000 + 1);
  await press({ example: "refused" });
  expect(made).toBe(2);
  expect(saved()).toMatchObject({ contract: "C2" });
});
