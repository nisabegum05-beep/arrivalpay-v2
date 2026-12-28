import { describe, expect, it } from "vitest";
import { shortAddress, type WalletState, walletWords } from "./wallet-state.ts";

const ADDRESS = `GABC${"D".repeat(48)}WXYZ`;
const connected = (xlm?: string | null): WalletState => ({
  phase: "connected",
  address: ADDRESS,
  xlm,
});

const CASES: [string, WalletState, RegExp, RegExp, string][] = [
  ["nothing was tried", { phase: "none" }, /Have a Stellar wallet/, /Varial/, "Connect wallet"],
  ["it asks", { phase: "connecting" }, /Open your wallet/, /allow this page/i, "Connecting…"],
  ["there is none", { phase: "missing" }, /No wallet found/, /without one/, "Try again"],
  ["the visitor said no", { phase: "refused" }, /did not say yes/, /Nothing was/, "Try again"],
  ["it is elsewhere", { phase: "wrong-network" }, /another network/, /Testnet/, "Try again"],
  ["it is there", connected("9999.5"), /is the family now/, /GABC…WXYZ.*9,999\.5/, "Disconnect"],
];

describe("what is said about the wallet", () => {
  it.each(CASES)("when %s", (_when, state, title, text, button) => {
    expect(walletWords(state).title).toMatch(title);
    expect(walletWords(state).text).toMatch(text);
    expect(walletWords(state).button).toBe(button);
  });

  it("tells an account that is new on Testnet that it gets free test XLM", () => {
    expect(walletWords(connected(null)).text).toMatch(/new on Testnet.*free test XLM/);
  });

  it("does not make up a balance that it could not read", () => {
    expect(walletWords(connected()).text).not.toMatch(/\d|XLM/);
  });

  it("says which wallet it is, by its name of today", () => {
    for (const phase of ["none", "missing"] as const) {
      expect(walletWords({ phase }).text).toMatch(/Varial/);
      expect(walletWords({ phase }).text).not.toMatch(/Freighter/);
    }
  });
});

it("shortens an address so that both ends can be compared", () => {
  expect(shortAddress(ADDRESS)).toBe("GABC…WXYZ");
});
