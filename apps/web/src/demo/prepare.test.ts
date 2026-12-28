import { type AccountSnapshot, loadAccount, readReserve, readSchool } from "@arrivalpay/stellar";
import { Keypair } from "@stellar/stellar-sdk";
import { beforeEach, expect, it, vi } from "vitest";
import { UNIT } from "../testing/demo-state.ts";
import { memory } from "../testing/memory.ts";
import { EXAMPLES } from "./examples.ts";
import { Kept } from "./kept.ts";
import { prepare } from "./prepare.ts";
import type { SetupStepId } from "./state.ts";

/** Only what the chain says is made up here. */
vi.mock("@arrivalpay/stellar", async (original) => ({
  ...(await original<typeof import("@arrivalpay/stellar")>()),
  loadAccount: vi.fn(),
  readReserve: vi.fn(),
  readSchool: vi.fn(),
}));

const key = () => Keypair.random();
const wallet = key().publicKey();
const people = ["family", "agent", "school", "checker 1", "checker 2", "checker 3", "student"];
const kept = (withWallet: boolean) =>
  new Kept({
    version: 2,
    example: "refused",
    contract: "C",
    asset: { code: "TESTUSD", issuer: key().publicKey() },
    secrets: Object.fromEntries(people.map((who) => [who, key().secret()])),
    sellers: {},
    links: {},
    log: [],
    wallet: withWallet ? wallet : undefined,
  });

const openedFor = (assetAccess: AccountSnapshot["assetAccess"]) =>
  vi.mocked(loadAccount).mockResolvedValue({ assetAccess, assetBalance: "0" } as AccountSnapshot);

beforeEach(() => {
  vi.stubGlobal("sessionStorage", memory());
  vi.mocked(readReserve).mockResolvedValue(0n);
  vi.mocked(readSchool).mockResolvedValue({ limit: 0n, openTotal: 0n });
  openedFor("missing");
});

it("asks nobody but the agency when there is no wallet", async () => {
  const sent: SetupStepId[] = [];
  await prepare(kept(false), EXAMPLES.refused, (step) => Promise.resolve(void sent.push(step)));
  expect(sent).toEqual(["deposit", "limit"]);
});

it("does not repeat what was done before a reload", async () => {
  vi.mocked(readReserve).mockResolvedValue(100n * UNIT);
  openedFor("full");
  const sent: SetupStepId[] = [];
  await prepare(kept(true), EXAMPLES.refused, (step) => Promise.resolve(void sent.push(step)));
  expect(sent).toEqual(["limit"]);
});

it("lets the agency finish before it says that the wallet has refused", async () => {
  const sent: SetupStepId[] = [];
  const send = async (step: SetupStepId) => {
    if (step === "wallet") throw new Error("refused");
    await new Promise((resolve) => setTimeout(resolve, 5));
    sent.push(step);
  };
  await expect(prepare(kept(true), EXAMPLES.refused, send)).rejects.toThrow("refused");
  expect(sent).toEqual(["deposit", "limit"]);
});
