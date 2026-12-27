import { describe, expect, it } from "vitest";
import {
  contractError,
  parseContractErrorCode,
  safeContractError,
  safeSimulationError,
  SorobanError,
} from "./contract-error.ts";

describe("contract error code mapping", () => {
  it("extracts the code from the RPC's raw error text", () => {
    expect(parseContractErrorCode("HostError: Error(Contract, #5)\n\nEvent log...")).toBe(5);
    expect(parseContractErrorCode("no code here")).toBeUndefined();
  });

  it("maps every documented contract error code to a distinct, readable error", () => {
    const codes = Array.from({ length: 20 }, (_, index) => 101 + index);
    const seen = new Set<string>();
    for (const code of codes) {
      const error = contractError(code);
      expect(error).toBeInstanceOf(SorobanError);
      expect(error.code).not.toBe("INVALID_RESPONSE");
      seen.add(error.code);
    }
    expect(seen.size).toBe(codes.length);
  });

  it("treats an unrecognized contract error code as an invalid response, not a guess", () => {
    expect(contractError(999).code).toBe("INVALID_RESPONSE");
  });

  it("does not mistake the token contract's low codes for ours", () => {
    for (const code of [10, 13]) expect(contractError(code).code).toBe("INVALID_RESPONSE");
  });

  it("explains the token errors that a payment can meet", () => {
    const error = (code: number) => safeSimulationError(`HostError: Error(Contract, #${code})`);
    expect(error(10).code).toBe("TOKEN_BALANCE");
    expect(error(13).code).toBe("TOKEN_TRUSTLINE");
  });

  it("falls back to a simulation-failed error when no contract code is present", () => {
    expect(safeSimulationError("some unrelated RPC failure").code).toBe("SIMULATION_FAILED");
  });

  it("passes a SorobanError through safeContractError and wraps anything else as NETWORK", () => {
    const original = new SorobanError("WALLET_REJECTED", "no");
    expect(safeContractError(original)).toBe(original);
    expect(safeContractError(new TypeError("boom")).code).toBe("NETWORK");
  });
});
