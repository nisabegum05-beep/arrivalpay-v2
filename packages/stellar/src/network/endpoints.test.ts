import { describe, expect, it } from "vitest";
import { parseEndpoints } from "./endpoints.ts";

describe("network settings safety boundaries", () => {
  it("supports empty setup, defaulting to Testnet", () => {
    const config = parseEndpoints({ network: "" });
    expect(config.network).toBe("testnet");
    expect(config.horizonUrl).toBe("https://horizon-testnet.stellar.org");
    expect(config.rpcUrl).toBe("https://soroban-testnet.stellar.org");
  });

  it.each(["mainnet", "public", "futurenet"])("rejects the unsupported %s network", (network) => {
    expect(() => parseEndpoints({ network: network })).toThrow("Testnet only");
  });

  it.each([
    "http://horizon-testnet.stellar.org",
    "https://horizon-testnet.stellar.org.attacker.example",
    "https://attacker.example",
    "https://secret@horizon-testnet.stellar.org",
    "https://horizon-testnet.stellar.org/auth",
    "https://horizon-testnet.stellar.org/?token=sensitive",
    "not a url",
  ])("rejects an unsafe endpoint without echoing its value: %s", (endpoint) => {
    expect(() => parseEndpoints({ horizonUrl: endpoint })).toThrow();
    try {
      parseEndpoints({ horizonUrl: endpoint });
    } catch (error) {
      expect((error as Error).message).not.toContain(endpoint);
    }
  });

  it("rejects mainnet Horizon and RPC settings", () => {
    expect(() =>
      parseEndpoints({
        horizonUrl: "https://horizon.stellar.org",
      }),
    ).toThrow();
    expect(() =>
      parseEndpoints({
        rpcUrl: "https://mainnet.example",
      }),
    ).toThrow();
  });

  it("normalizes the supported endpoint with a trailing slash", () => {
    expect(
      parseEndpoints({
        horizonUrl: " https://horizon-testnet.stellar.org/ ",
      }).horizonUrl,
    ).toBe("https://horizon-testnet.stellar.org");
  });
});
