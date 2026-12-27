import { Keypair } from "@stellar/stellar-sdk/base";
import { describe, expect, it } from "vitest";
import { createRequest, parseRequestUrl, requestUrl, validateRequest } from "./request.ts";
const asset = { code: "TESTUSD", issuer: Keypair.random().publicKey() };
const page = "https://arrivalpay.example/arrival-services";
describe("QR request trust boundaries", () => {
  it("round trips a same-origin request with a text memo under 28 bytes", () => {
    const r = createRequest(Keypair.random().publicKey(), "1.0000001", asset);
    expect(parseRequestUrl(requestUrl(r, page), page, asset)).toEqual(r);
    expect(new TextEncoder().encode(r.reference).length).toBeLessThanOrEqual(28);
  });
  it("rejects mainnet, invalid recipients, excess precision, stale requests and excessive amounts", () => {
    const r = createRequest(Keypair.random().publicKey(), "1", asset);
    for (const patch of [
      { network: "public" },
      { recipient: "G".repeat(56) },
      { amount: "1.00000001" },
      { amount: "10001" },
      { amount: "0" },
      { amount: "1e3" },
      { expiresAt: 0 },
    ])
      expect(() => validateRequest({ ...r, ...patch }, asset)).toThrow();
  });
  it("rejects payment links from other origins or paths", () => {
    const r = createRequest(Keypair.random().publicKey(), "1", asset);
    expect(() =>
      parseRequestUrl(requestUrl(r, "https://attacker.example/arrival-services"), page, asset),
    ).toThrow();
    expect(() =>
      parseRequestUrl(requestUrl(r, page).replace("/arrival-services", "/student"), page, asset),
    ).toThrow();
  });
  it("rejects the same asset code from another issuer, and another asset code", () => {
    const r = createRequest(Keypair.random().publicKey(), "1", asset);
    for (const patch of [{ issuer: Keypair.random().publicKey() }, { asset: "USDC" }])
      expect(() => validateRequest({ ...r, ...patch }, asset)).toThrow("Testnet TESTUSD");
  });
  it("rejects a link without a readable request", () => {
    for (const hash of ["", "#pay=", "#pay=not-json", "#other=1"])
      expect(() => parseRequestUrl(page + hash, page, asset)).toThrow();
  });
});
